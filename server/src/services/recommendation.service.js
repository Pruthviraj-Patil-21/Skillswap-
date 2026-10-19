import { prisma } from '../config/prisma.js';
import { getEmbedding, cosineSimilarity, sanitizeEmbeddingText } from './ai.service.js';
import { isPgVectorAvailable, saveVectorNative } from './pgvector.service.js';

/**
 * AI & Multi-Factor Peer Recommendation Service
 * Matches students based on:
 * 1. Semantic relevance of learning goal / desired skill to offered skills (embeddings or pgvector)
 * 2. Reciprocal skill compatibility (Candidate wants what Requesting User teaches)
 * 3. Genuine student expertise & proficiency (Advanced > Intermediate > Beginner)
 * 4. Actual activity & reputation (Karma score & verified completed exchanges)
 * 5. Campus preference alignment (Same department / availability)
 * 6. Hard eligibility filters (Verified, active, non-suspended, non-blocked, distinct student accounts)
 * 7. Working keyword/category matching fallback when AI is unavailable or offline
 */
export async function getPeerRecommendations({
  userId,
  query,
  skillId,
  categoryId,
  department,
  year,
  limit = 10,
}) {
  // 1. Fetch requesting user profile, blocked lists, and skills they teach/learn
  const requestingUser = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      profile: {
        include: {
          skills: {
            include: {
              skill: { include: { category: true } },
            },
          },
        },
      },
      blockedUsers: true,
      blockedByUsers: true,
    },
  });

  if (!requestingUser || !requestingUser.profile) {
    return [];
  }

  // Set of IDs to strictly exclude from recommendations
  const blockedUserIds = new Set([
    ...requestingUser.blockedUsers.map((b) => b.blockedId),
    ...requestingUser.blockedByUsers.map((b) => b.blockerId),
    userId, // Never recommend oneself
  ]);

  // Skills the requesting student can teach (for complementary two-way swap matching)
  const userTeachesSkills = requestingUser.profile.skills.filter((s) => s.type === 'TEACH');
  const userTeachesSkillIds = new Set(userTeachesSkills.map((s) => s.skillId));

  // Skills the requesting student wants to learn (used as default goals if no explicit query is passed)
  const userLearnsSkills = requestingUser.profile.skills.filter((s) => s.type === 'LEARN');

  // 2. Determine target query text & generate query embedding vector
  let queryText = (query || '').trim();
  let targetSkill = null;

  if (skillId) {
    targetSkill = await prisma.skill.findUnique({
      where: { id: skillId },
      include: { category: true },
    });
    if (targetSkill && !queryText) {
      queryText = `${targetSkill.name} ${targetSkill.category?.name || ''} ${targetSkill.description || ''}`.trim();
    }
  }

  // If no explicit search query was typed, use the student's listed learning goals as default query
  if (!queryText && userLearnsSkills.length > 0) {
    queryText = userLearnsSkills
      .map((s) => `${s.skill.name} ${s.description || ''}`)
      .join(' ')
      .trim();
  }

  // Generate embedding using configurable AI provider (with graceful fallback handling)
  let queryVector = null;
  let isAiFallback = false;

  if (queryText) {
    try {
      queryVector = await getEmbedding(queryText);
    } catch (err) {
      console.warn('[Recommendation Service] Embedding generation error, utilizing keyword fallback:', err.message);
      queryVector = null;
    }
  }

  if (!queryVector) {
    isAiFallback = true;
  }

  // 3. HARD ELIGIBILITY FILTERS:
  // - Only active, verified college students (role: STUDENT, isVerified: true, verificationStatus: APPROVED)
  // - Not suspended (isSuspended: false)
  // - Not blocked by or blocker of requesting student
  // - Has an active student profile with at least one TEACH skill
  // - Respects optional department, year, or category filters
  const candidates = await prisma.user.findMany({
    where: {
      id: { notIn: Array.from(blockedUserIds) },
      role: 'STUDENT',
      isSuspended: false,
      isVerified: true,
      verificationStatus: 'APPROVED',
      profile: {
        is: {
          ...(department ? { department } : {}),
          ...(year ? { year } : {}),
          skills: {
            some: {
              type: 'TEACH',
              ...(categoryId ? { skill: { categoryId } } : {}),
              ...(skillId ? { skillId } : {}),
            },
          },
        },
      },
    },
    include: {
      profile: {
        include: {
          skills: {
            include: {
              skill: { include: { category: true } },
            },
          },
        },
      },
      feedbacksReceived: {
        select: { rating: true },
      },
    },
    take: 60,
  });

  const normalizedQueryLower = queryText ? sanitizeEmbeddingText(queryText).toLowerCase() : '';
  const queryTokens = normalizedQueryLower ? normalizedQueryLower.split(/[\s,./\-_+()]+/).filter((t) => t.length > 2) : [];

  // Check pgvector support once
  const pgVectorEnabled = await isPgVectorAvailable(prisma);

  // 4. Score and rank candidates
  const scoredCandidates = [];

  for (const candidate of candidates) {
    const profile = candidate.profile;
    if (!profile) continue;

    const offeredSkills = profile.skills.filter((s) => s.type === 'TEACH');
    const wantedSkills = profile.skills.filter((s) => s.type === 'LEARN');

    if (offeredSkills.length === 0) continue;

    let maxSemanticScore = 0;
    let bestMatchedSkill = null;
    let maxKeywordScore = 0;

    // Check each offered skill
    for (const userSkill of offeredSkills) {
      const skillName = userSkill.skill.name.toLowerCase();
      const catName = (userSkill.skill.category?.name || '').toLowerCase();
      const desc = (userSkill.description || '').toLowerCase();
      const fullSkillText = `${skillName} ${catName} ${desc}`;

      // Keyword matching score calculation
      let currentKeywordScore = 0;
      if (normalizedQueryLower) {
        if (skillName === normalizedQueryLower) {
          currentKeywordScore += 0.9;
        } else if (skillName.includes(normalizedQueryLower) || normalizedQueryLower.includes(skillName)) {
          currentKeywordScore += 0.7;
        } else if (catName.includes(normalizedQueryLower) || normalizedQueryLower.includes(catName)) {
          currentKeywordScore += 0.5;
        }

        // Token overlap
        let tokenMatches = 0;
        for (const token of queryTokens) {
          if (fullSkillText.includes(token)) {
            tokenMatches++;
          }
        }
        if (queryTokens.length > 0) {
          currentKeywordScore += (tokenMatches / queryTokens.length) * 0.4;
        }
      }

      currentKeywordScore = Math.min(1.0, currentKeywordScore);
      if (currentKeywordScore > maxKeywordScore) {
        maxKeywordScore = currentKeywordScore;
      }

      // Semantic vector similarity calculation
      if (queryVector) {
        let skillVector = null;
        if (userSkill.embedding) {
          try {
            skillVector = JSON.parse(userSkill.embedding);
          } catch {
            skillVector = null;
          }
        }

        // Check dimension mismatch or missing embedding
        if (!skillVector || skillVector.length !== queryVector.length) {
          try {
            skillVector = await getEmbedding(`${userSkill.skill.name} ${userSkill.skill.category?.name || ''} ${userSkill.description || ''}`);
            if (skillVector) {
              // Cache updated embedding asynchronously
              prisma.userSkill
                .update({
                  where: { id: userSkill.id },
                  data: { embedding: JSON.stringify(skillVector) },
                })
                .then(() => {
                  if (pgVectorEnabled) {
                    saveVectorNative(prisma, 'UserSkill', userSkill.id, skillVector);
                  }
                })
                .catch(() => {});
            }
          } catch {
            skillVector = null;
          }
        }

        if (skillVector && skillVector.length === queryVector.length) {
          const sim = cosineSimilarity(queryVector, skillVector);
          // Effective match considers both semantic vector distance and direct skill-name alignment
          const effectiveMatch = sim + (currentKeywordScore >= 0.5 ? 0.08 : 0);
          if (effectiveMatch > maxSemanticScore) {
            maxSemanticScore = sim;
            bestMatchedSkill = userSkill;
          }
        }
      } else {
        // Fallback mode without embeddings: choose skill with best keyword score
        if (!bestMatchedSkill || currentKeywordScore > maxKeywordScore) {
          bestMatchedSkill = userSkill;
        }
      }
    }

    if (!bestMatchedSkill) {
      bestMatchedSkill = offeredSkills[0];
    }

    // Two-way Reciprocal Swap Compatibility:
    // Does the candidate want to learn something the requesting student teaches?
    const complementarySkill = wantedSkills.find((w) => userTeachesSkillIds.has(w.skillId));
    const hasComplementaryMatch = Boolean(complementarySkill);

    // Expertise & Proficiency Weight
    const proficiencyMultipliers = {
      BEGINNER: 1.0,
      INTERMEDIATE: 1.12,
      ADVANCED: 1.25,
    };
    const profMultiplier = proficiencyMultipliers[bestMatchedSkill.proficiency] || 1.0;

    // Student Karma Score / Feedback rating weight
    const ratings = candidate.feedbacksReceived.map((f) => f.rating);
    const avgRating = ratings.length > 0 ? ratings.reduce((a, b) => a + b, 0) / ratings.length : profile.karmaScore || 5.0;
    const ratingWeight = Math.min(1.0, Math.max(0.1, avgRating / 5.0));

    // Experience / Activity bonus (completed exchanges)
    const experienceBonus = Math.min(0.1, (profile.totalExchanges || 0) * 0.02);

    // Campus Department Preference (same department bonus for physical proximity)
    const sameDepartmentBonus = requestingUser.profile.department === profile.department ? 0.05 : 0;

    // Composite Rank Calculation
    let compositeScore = 0;
    const relevanceScore = queryVector ? maxSemanticScore : maxKeywordScore;

    if (queryText) {
      compositeScore =
        (relevanceScore * 0.50) +
        (hasComplementaryMatch ? 0.25 : 0) +
        (ratingWeight * 0.12) +
        experienceBonus +
        sameDepartmentBonus;
      compositeScore *= profMultiplier;
    } else {
      // General discovery ranking without explicit query
      compositeScore =
        (hasComplementaryMatch ? 0.40 : 0.15) +
        (ratingWeight * 0.25) +
        experienceBonus +
        sameDepartmentBonus;
      compositeScore *= profMultiplier;
    }

    // 5. Construct Truthful, Factual Explanation (NO fabricated data)
    let matchReason = '';
    const matchPct = Math.min(99, Math.round(relevanceScore * 100));

    if (queryVector && maxSemanticScore > 0.45) {
      if (hasComplementaryMatch) {
        matchReason = `Offers ${bestMatchedSkill.proficiency.toLowerCase()} ${bestMatchedSkill.skill.name} (${matchPct}% match) and wants to learn ${complementarySkill.skill.name} that you teach.`;
      } else {
        matchReason = `Offers ${bestMatchedSkill.proficiency.toLowerCase()} ${bestMatchedSkill.skill.name} with ${matchPct}% semantic relevance to your goal.`;
      }
    } else if (hasComplementaryMatch) {
      matchReason = `Reciprocal swap match: wants to learn ${complementarySkill.skill.name} which you teach; offers ${bestMatchedSkill.skill.name}.`;
    } else if (maxKeywordScore > 0.4) {
      matchReason = `Direct match: offers ${bestMatchedSkill.proficiency.toLowerCase()} ${bestMatchedSkill.skill.name} in ${profile.department}.`;
    } else if (profile.karmaScore >= 4.8) {
      matchReason = `Top-rated peer (${profile.karmaScore.toFixed(1)}★ karma) in ${profile.department} offering ${bestMatchedSkill.skill.name}.`;
    } else {
      matchReason = `Verified student peer offering ${bestMatchedSkill.skill.name} (${bestMatchedSkill.proficiency.toLowerCase()}).`;
    }

    scoredCandidates.push({
      student: {
        id: candidate.id,
        fullName: candidate.fullName,
        email: candidate.email,
        department: profile.department,
        year: profile.year,
        bio: profile.bio,
        avatarUrl: profile.avatarUrl,
        availability: profile.availability,
        karmaScore: profile.karmaScore,
        totalExchanges: profile.totalExchanges,
        offeredSkills: offeredSkills.map((s) => ({
          id: s.id,
          skillId: s.skillId,
          name: s.skill.name,
          category: s.skill.category?.name || 'General',
          proficiency: s.proficiency,
          description: s.description,
        })),
        wantedSkills: wantedSkills.map((s) => ({
          id: s.id,
          skillId: s.skillId,
          name: s.skill.name,
          category: s.skill.category?.name || 'General',
          proficiency: s.proficiency,
          description: s.description,
        })),
      },
      matchReason,
      matchScore: Number(compositeScore.toFixed(3)),
      matchPercentage: Math.max(10, Math.min(99, Math.round(relevanceScore * 100))),
      bestMatchedSkill: {
        id: bestMatchedSkill.id,
        skillId: bestMatchedSkill.skillId,
        name: bestMatchedSkill.skill.name,
        category: bestMatchedSkill.skill.category?.name || 'General',
        proficiency: bestMatchedSkill.proficiency,
        description: bestMatchedSkill.description,
      },
      hasComplementaryMatch,
      complementarySkillName: complementarySkill ? complementarySkill.skill.name : null,
      isFallback: isAiFallback,
    });
  }

  // Sort by composite score descending
  scoredCandidates.sort((a, b) => b.matchScore - a.matchScore);

  return scoredCandidates.slice(0, limit);
}

import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { BadRequestError, NotFoundError, ForbiddenError } from '../utils/errors.js';
import { successResponse } from '../utils/response.js';
import { getPeerRecommendations } from '../services/recommendation.service.js';
import { getEmbedding } from '../services/ai.service.js';
import { logAudit } from '../services/audit.service.js';

export const createCategorySchema = {
  body: z.object({
    name: z.string().min(2, 'Category name must be at least 2 characters'),
    description: z.string().max(500).optional(),
    icon: z.string().max(100).optional(),
  }),
};

export const updateCategorySchema = {
  body: z.object({
    name: z.string().min(2, 'Category name must be at least 2 characters').optional(),
    description: z.string().max(500).optional(),
    icon: z.string().max(100).optional(),
  }),
};

export const createSkillSchema = {
  body: z.object({
    name: z.string().min(2, 'Skill name must be at least 2 characters'),
    categoryId: z.string().uuid(),
    description: z.string().max(500).optional(),
  }),
};

export const updateSkillSchema = {
  body: z.object({
    name: z.string().min(2, 'Skill name must be at least 2 characters').optional(),
    categoryId: z.string().uuid().optional(),
    description: z.string().max(500).optional(),
  }),
};

export const addUserSkillSchema = {
  body: z.object({
    skillId: z.string().uuid(),
    type: z.enum(['TEACH', 'LEARN']),
    proficiency: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).optional(),
    description: z.string().max(500).optional(),
  }),
};

export const updateUserSkillSchema = {
  body: z.object({
    proficiency: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).optional(),
    description: z.string().max(500).optional(),
  }),
};

export const getCategories = async (req, res, next) => {
  try {
    const categories = await prisma.skillCategory.findMany({
      include: {
        skills: {
          orderBy: { name: 'asc' },
        },
      },
      orderBy: { name: 'asc' },
    });
    return successResponse(res, 'Skill categories retrieved.', categories);
  } catch (error) {
    next(error);
  }
};

export const createSkill = async (req, res, next) => {
  try {
    const { name, categoryId, description } = req.body;
    const cleanName = name.trim();

    const existing = await prisma.skill.findUnique({
      where: { name: cleanName },
    });
    if (existing) {
      return successResponse(res, 'Skill already exists.', existing);
    }

    // Generate embedding for skill
    const embedding = await getEmbedding(`${cleanName} ${description || ''}`);

    const skill = await prisma.skill.create({
      data: {
        name: cleanName,
        categoryId,
        description: description?.trim() || null,
        embedding: JSON.stringify(embedding),
      },
      include: { category: true },
    });

    return successResponse(res, 'Skill created successfully.', skill, 201);
  } catch (error) {
    next(error);
  }
};

export const addUserSkill = async (req, res, next) => {
  try {
    const { skillId, type, proficiency = 'INTERMEDIATE', description } = req.body;
    const profile = await prisma.studentProfile.findUnique({
      where: { userId: req.user.id },
    });

    if (!profile) {
      throw new NotFoundError('Student profile not found.');
    }

    const skill = await prisma.skill.findUnique({
      where: { id: skillId },
      include: { category: true },
    });
    if (!skill) {
      throw new NotFoundError('Skill not found.');
    }

    const cleanDesc = description?.trim() || null;

    // Check if user skill already exists
    const existing = await prisma.userSkill.findUnique({
      where: {
        profileId_skillId_type: {
          profileId: profile.id,
          skillId,
          type,
        },
      },
    });

    let embedding = existing?.embedding || null;
    const descriptionChanged = !existing || existing.description !== cleanDesc;

    // Regenerate embedding only when relevant description changes or embedding is missing
    if (descriptionChanged || !embedding) {
      const embeddingText = `${skill.name} ${skill.category.name} ${cleanDesc || ''}`;
      const emb = await getEmbedding(embeddingText);
      if (emb) {
        embedding = JSON.stringify(emb);
      }
    }

    const userSkill = await prisma.userSkill.upsert({
      where: {
        profileId_skillId_type: {
          profileId: profile.id,
          skillId,
          type,
        },
      },
      update: {
        proficiency,
        description: cleanDesc,
        embedding,
      },
      create: {
        profileId: profile.id,
        skillId,
        type,
        proficiency,
        description: cleanDesc,
        embedding,
      },
      include: {
        skill: { include: { category: true } },
      },
    });

    return successResponse(res, 'Skill added to profile.', userSkill, 201);
  } catch (error) {
    next(error);
  }
};

export const removeUserSkill = async (req, res, next) => {
  try {
    const { userSkillId } = req.params;
    const profile = await prisma.studentProfile.findUnique({
      where: { userId: req.user.id },
    });

    if (!profile) {
      throw new NotFoundError('Student profile not found.');
    }

    await prisma.userSkill.deleteMany({
      where: {
        id: userSkillId,
        profileId: profile.id,
      },
    });

    return successResponse(res, 'Skill removed from profile.');
  } catch (error) {
    next(error);
  }
};

export const discoverSkills = async (req, res, next) => {
  try {
    const {
      q,
      categoryId,
      skillId,
      department,
      year,
      type = 'TEACH',
      page = 1,
      limit = 12,
    } = req.query;

    const skip = (Number(page) - 1) * Number(limit);
    const take = Number(limit);

    // Build filter
    const where = {
      type: type.toUpperCase(),
      profile: {
        user: {
          isSuspended: false,
          isVerified: true,
          ...(req.user ? { id: { not: req.user.id } } : {}),
        },
        ...(department ? { department: String(department) } : {}),
        ...(year ? { year: String(year) } : {}),
      },
      ...(categoryId ? { skill: { categoryId: String(categoryId) } } : {}),
      ...(skillId ? { skillId: String(skillId) } : {}),
      ...(q
        ? {
            OR: [
              { skill: { name: { contains: String(q), mode: 'insensitive' } } },
              { skill: { category: { name: { contains: String(q), mode: 'insensitive' } } } },
              { description: { contains: String(q), mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [total, userSkills] = await Promise.all([
      prisma.userSkill.count({ where }),
      prisma.userSkill.findMany({
        where,
        include: {
          skill: { include: { category: true } },
          profile: {
            include: {
              user: {
                select: {
                  id: true,
                  fullName: true,
                  isVerified: true,
                },
              },
            },
          },
        },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const formatted = userSkills.map((us) => ({
      id: us.id,
      type: us.type,
      proficiency: us.proficiency,
      description: us.description,
      skill: {
        id: us.skill.id,
        name: us.skill.name,
        category: us.skill.category.name,
      },
      student: {
        id: us.profile.user.id,
        fullName: us.profile.user.fullName,
        department: us.profile.department,
        year: us.profile.year,
        avatarUrl: us.profile.avatarUrl,
        karmaScore: us.profile.karmaScore,
        totalExchanges: us.profile.totalExchanges,
        availability: us.profile.availability,
      },
    }));

    return successResponse(res, 'Skills discovered.', {
      items: formatted,
      pagination: {
        total,
        page: Number(page),
        limit: take,
        pages: Math.ceil(total / take),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getRecommendations = async (req, res, next) => {
  try {
    const { q, skillId, categoryId, department, year, limit = 8 } = req.query;

    const recommendations = await getPeerRecommendations({
      userId: req.user.id,
      query: q,
      skillId,
      categoryId,
      department,
      year,
      limit: Number(limit),
    });

    return successResponse(res, 'Peer recommendations retrieved.', recommendations);
  } catch (error) {
    next(error);
  }
};

export const createCategory = async (req, res, next) => {
  try {
    const { name, description, icon } = req.body;
    const cleanName = name.trim();

    const existing = await prisma.skillCategory.findUnique({
      where: { name: cleanName },
    });
    if (existing) {
      throw new BadRequestError(`Skill category '${cleanName}' already exists.`);
    }

    const category = await prisma.skillCategory.create({
      data: {
        name: cleanName,
        description: description?.trim() || null,
        icon: icon?.trim() || null,
      },
      include: { skills: true },
    });

    await logAudit({
      actorId: req.user?.id,
      action: 'CATEGORY_CREATED',
      targetType: 'SkillCategory',
      targetId: category.id,
      details: { name: cleanName },
      req,
    });

    return successResponse(res, 'Skill category created successfully.', category, 201);
  } catch (error) {
    next(error);
  }
};

export const updateCategory = async (req, res, next) => {
  try {
    const { categoryId } = req.params;
    const { name, description, icon } = req.body;

    const existing = await prisma.skillCategory.findUnique({
      where: { id: categoryId },
    });
    if (!existing) {
      throw new NotFoundError('Skill category not found.');
    }

    const updated = await prisma.skillCategory.update({
      where: { id: categoryId },
      data: {
        ...(name && { name: name.trim() }),
        ...(description !== undefined && { description: description?.trim() || null }),
        ...(icon !== undefined && { icon: icon?.trim() || null }),
      },
    });

    await logAudit({
      actorId: req.user?.id,
      action: 'CATEGORY_UPDATED',
      targetType: 'SkillCategory',
      targetId: categoryId,
      details: { name, description },
      req,
    });

    return successResponse(res, 'Skill category updated successfully.', updated);
  } catch (error) {
    next(error);
  }
};

export const deleteCategory = async (req, res, next) => {
  try {
    const { categoryId } = req.params;

    const skillCount = await prisma.skill.count({
      where: { categoryId },
    });

    if (skillCount > 0) {
      throw new BadRequestError(
        `Cannot delete category. There are ${skillCount} skill(s) linked to this category. Please reassign or delete them first.`
      );
    }

    await prisma.skillCategory.delete({
      where: { id: categoryId },
    });

    await logAudit({
      actorId: req.user?.id,
      action: 'CATEGORY_DELETED',
      targetType: 'SkillCategory',
      targetId: categoryId,
      req,
    });

    return successResponse(res, 'Skill category deleted successfully.');
  } catch (error) {
    next(error);
  }
};

export const getSkills = async (req, res, next) => {
  try {
    const { q, categoryId, page = 1, limit = 50 } = req.query;

    const skip = (Number(page) - 1) * Number(limit);
    const take = Number(limit);

    const where = {
      ...(categoryId ? { categoryId: String(categoryId) } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: String(q), mode: 'insensitive' } },
              { description: { contains: String(q), mode: 'insensitive' } },
              { category: { name: { contains: String(q), mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const [total, skills] = await Promise.all([
      prisma.skill.count({ where }),
      prisma.skill.findMany({
        where,
        include: {
          category: true,
          _count: {
            select: {
              userSkills: true,
              requestsWanted: true,
            },
          },
        },
        skip,
        take,
        orderBy: { name: 'asc' },
      }),
    ]);

    const formatted = skills.map((s) => ({
      id: s.id,
      name: s.name,
      description: s.description,
      categoryId: s.categoryId,
      categoryName: s.category.name,
      totalStudentsOffering: s._count.userSkills,
      totalRequests: s._count.requestsWanted,
      createdAt: s.createdAt,
    }));

    return successResponse(res, 'Skills retrieved.', {
      items: formatted,
      pagination: {
        total,
        page: Number(page),
        limit: take,
        pages: Math.ceil(total / take),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getSkillById = async (req, res, next) => {
  try {
    const { skillId } = req.params;

    const skill = await prisma.skill.findUnique({
      where: { id: skillId },
      include: {
        category: true,
        userSkills: {
          include: {
            profile: {
              include: {
                user: { select: { id: true, fullName: true, isVerified: true } },
              },
            },
          },
        },
      },
    });

    if (!skill) {
      throw new NotFoundError('Skill not found.');
    }

    return successResponse(res, 'Skill retrieved.', skill);
  } catch (error) {
    next(error);
  }
};

export const updateSkill = async (req, res, next) => {
  try {
    const { skillId } = req.params;
    const { name, categoryId, description } = req.body;

    const existing = await prisma.skill.findUnique({
      where: { id: skillId },
    });
    if (!existing) {
      throw new NotFoundError('Skill not found.');
    }

    let embedding = existing.embedding;
    if (name || description) {
      const text = `${name || existing.name} ${description || existing.description || ''}`;
      const emb = await getEmbedding(text);
      embedding = JSON.stringify(emb);
    }

    const updated = await prisma.skill.update({
      where: { id: skillId },
      data: {
        ...(name && { name: name.trim() }),
        ...(categoryId && { categoryId }),
        ...(description !== undefined && { description: description?.trim() || null }),
        embedding,
      },
      include: { category: true },
    });

    await logAudit({
      actorId: req.user?.id,
      action: 'SKILL_UPDATED',
      targetType: 'Skill',
      targetId: skillId,
      details: { name, categoryId },
      req,
    });

    return successResponse(res, 'Skill updated successfully.', updated);
  } catch (error) {
    next(error);
  }
};

export const deleteSkill = async (req, res, next) => {
  try {
    const { skillId } = req.params;

    // Check if in active exchange requests
    const activeRequests = await prisma.exchangeRequest.count({
      where: {
        OR: [{ skillWantedId: skillId }, { skillOfferedId: skillId }],
        status: { in: ['PENDING', 'ACCEPTED'] },
      },
    });

    if (activeRequests > 0) {
      throw new BadRequestError(
        'Cannot delete skill. It is currently involved in active peer exchange requests.'
      );
    }

    await prisma.skill.delete({
      where: { id: skillId },
    });

    await logAudit({
      actorId: req.user?.id,
      action: 'SKILL_DELETED',
      targetType: 'Skill',
      targetId: skillId,
      req,
    });

    return successResponse(res, 'Skill deleted successfully.');
  } catch (error) {
    next(error);
  }
};

export const updateUserSkill = async (req, res, next) => {
  try {
    const { userSkillId } = req.params;
    const { proficiency, description } = req.body;

    const profile = await prisma.studentProfile.findUnique({
      where: { userId: req.user.id },
    });
    if (!profile) {
      throw new NotFoundError('Student profile not found.');
    }

    const existing = await prisma.userSkill.findFirst({
      where: { id: userSkillId, profileId: profile.id },
      include: { skill: { include: { category: true } } },
    });
    if (!existing) {
      throw new NotFoundError('User skill not found or does not belong to you.');
    }

    let embedding = existing.embedding;
    const cleanDesc = description !== undefined ? (description?.trim() || null) : existing.description;
    const descriptionChanged = description !== undefined && cleanDesc !== existing.description;

    // Regenerate embedding only if description actually changed or embedding is null
    if (descriptionChanged || !embedding) {
      const text = `${existing.skill.name} ${existing.skill.category.name} ${cleanDesc || ''}`;
      const emb = await getEmbedding(text);
      if (emb) {
        embedding = JSON.stringify(emb);
      }
    }

    const updated = await prisma.userSkill.update({
      where: { id: userSkillId },
      data: {
        ...(proficiency && { proficiency }),
        ...(description !== undefined && { description: description?.trim() || null }),
        embedding,
      },
      include: { skill: { include: { category: true } } },
    });

    return successResponse(res, 'Skill proficiency updated.', updated);
  } catch (error) {
    next(error);
  }
};


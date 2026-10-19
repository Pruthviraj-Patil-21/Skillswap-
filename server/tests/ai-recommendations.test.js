import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import {
  generateLocalEmbedding,
  cosineSimilarity,
  sanitizeEmbeddingText,
  getEmbedding,
} from '../src/services/ai.service.js';

describe('AI-Powered Peer Recommendation Engine Tests', () => {
  let studentToken = '';
  let studentId = '';
  let priyaId = '';
  let snehaPendingId = '';
  let adminId = '';

  beforeAll(async () => {
    // 1. Authenticate Aarav Sharma (Verified Student)
    const studentLogin = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'aarav.sharma@apex.edu',
        password: 'Password123!',
      });
    expect(studentLogin.status).toBe(200);
    studentToken = studentLogin.body.data.token;
    studentId = studentLogin.body.data.user.id;

    // 2. Fetch Priya Patel (Verified student teaching Flutter)
    const priya = await prisma.user.findUnique({
      where: { email: 'priya.patel@apex.edu' },
    });
    priyaId = priya.id;

    // 3. Fetch Sneha Gupta (Unverified / PENDING student)
    await prisma.user.update({
      where: { email: 'sneha.gupta@apex.edu' },
      data: { isVerified: false, verificationStatus: 'PENDING' },
    });
    const sneha = await prisma.user.findUnique({
      where: { email: 'sneha.gupta@apex.edu' },
    });
    snehaPendingId = sneha.id;

    // 4. Fetch an Admin user
    const admin = await prisma.user.findUnique({
      where: { email: 'admin.platform@apex.edu' },
    });
    adminId = admin.id;
  });

  // ============================================================================
  // 1. AI Vectorizer, Domain Expansion & Cosine Similarity Unit Tests
  // ============================================================================
  describe('Local Domain-Aware Vectorizer & Similarity Unit Tests', () => {
    it('generateLocalEmbedding should output a normalized 128-dimensional dense vector', () => {
      const vec = generateLocalEmbedding('Flutter mobile app development with Dart');
      expect(Array.isArray(vec)).toBe(true);
      expect(vec.length).toBe(128);

      // Verify L2 normalization: sum of squares ≈ 1.0
      const sumSq = vec.reduce((sum, val) => sum + val * val, 0);
      expect(sumSq).toBeGreaterThan(0.98);
      expect(sumSq).toBeLessThan(1.02);
    });

    it('cosineSimilarity should return 1.0 for identical vectors and 0.0 for orthogonal/empty', () => {
      const vecA = generateLocalEmbedding('Machine learning in Python');
      const simIdentical = cosineSimilarity(vecA, vecA);
      expect(simIdentical).toBeCloseTo(1.0, 3);

      const empty = new Array(128).fill(0);
      expect(cosineSimilarity(vecA, empty)).toBe(0);
      expect(cosineSimilarity([], vecA)).toBe(0);
      expect(cosineSimilarity(null, vecA)).toBe(0);
    });

    it('Semantic synonyms should yield high similarity for related technologies (Flutter <-> Android mobile)', () => {
      const vecFlutter = generateLocalEmbedding('Flutter cross-platform mobile apps');
      const vecAndroid = generateLocalEmbedding('Android Kotlin mobile app development');
      const vecCooking = generateLocalEmbedding('Culinary gourmet baking and pastry design');

      const techSim = cosineSimilarity(vecFlutter, vecAndroid);
      const unrelatedSim = cosineSimilarity(vecFlutter, vecCooking);

      expect(techSim).toBeGreaterThan(unrelatedSim);
      expect(techSim).toBeGreaterThan(0.40);
    });
  });

  // ============================================================================
  // 2. Data Privacy & Leakage Safeguard Tests
  // ============================================================================
  describe('Data Privacy & Sensitive Content Stripping', () => {
    it('sanitizeEmbeddingText must strip emails, passwords, tokens, and phone numbers', () => {
      const sensitiveInput =
        'Looking for Python tutor. Contact me at aarav@apex.edu or +1 (555) 234-5678. password=SuperSecret! token: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4ifQ.secret';
      const sanitized = sanitizeEmbeddingText(sensitiveInput);

      expect(sanitized).not.toContain('aarav@apex.edu');
      expect(sanitized).not.toContain('SuperSecret');
      expect(sanitized).not.toContain('eyJ');
      expect(sanitized).not.toContain('555');
      expect(sanitized).toContain('Looking for Python tutor.');
    });

    it('sanitizeEmbeddingText handles empty, null, or malformed inputs safely', () => {
      expect(sanitizeEmbeddingText(null)).toBe('');
      expect(sanitizeEmbeddingText(undefined)).toBe('');
      expect(sanitizeEmbeddingText('')).toBe('');
      expect(sanitizeEmbeddingText(12345)).toBe('');
    });
  });

  // ============================================================================
  // 3. Embedding Storage & Conditional Regeneration Rules
  // ============================================================================
  describe('Embedding Storage & Conditional Regeneration Rules', () => {
    let tempSkill = null;
    let createdUserSkill = null;

    beforeAll(async () => {
      const cat = await prisma.skillCategory.findFirst();
      tempSkill = await prisma.skill.create({
        data: {
          name: `Temp Unique Skill ${Date.now()}`,
          categoryId: cat.id,
          description: 'Temporary skill for embedding caching test',
        },
      });
    });

    it('addUserSkill stores initial embedding on creation', async () => {
      const addRes = await request(app)
        .post('/api/skills/my-skills')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          skillId: tempSkill.id,
          type: 'TEACH',
          proficiency: 'BEGINNER',
          description: 'Initial skill description for embedding caching test',
        });
      expect(addRes.status).toBe(201);
      createdUserSkill = addRes.body.data;
      expect(createdUserSkill.embedding).toBeDefined();

      const parsedEmb = JSON.parse(createdUserSkill.embedding);
      expect(parsedEmb.length).toBe(128);
    });

    it('updateUserSkill does NOT regenerate embedding if only proficiency changes', async () => {
      const initialEmbedding = createdUserSkill.embedding;

      const updateRes = await request(app)
        .patch(`/api/skills/my-skills/${createdUserSkill.id}`)
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          proficiency: 'ADVANCED',
          // description omitted -> unchanged
        });
      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.proficiency).toBe('ADVANCED');
      // Embedding must remain identical
      expect(updateRes.body.data.embedding).toBe(initialEmbedding);
    });

    it('updateUserSkill regenerates embedding when description content actually changes', async () => {
      const oldEmbedding = createdUserSkill.embedding;

      const updateRes = await request(app)
        .patch(`/api/skills/my-skills/${createdUserSkill.id}`)
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          description: 'Completely revamped advanced workshop on cloud infrastructure and docker microservices',
        });
      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.embedding).not.toBe(oldEmbedding);

      const parsedNew = JSON.parse(updateRes.body.data.embedding);
      expect(parsedNew.length).toBe(128);
    });

    afterAll(async () => {
      if (createdUserSkill) {
        await prisma.userSkill.delete({ where: { id: createdUserSkill.id } }).catch(() => {});
      }
      if (tempSkill) {
        await prisma.skill.delete({ where: { id: tempSkill.id } }).catch(() => {});
      }
    });
  });

  // ============================================================================
  // 4. Hard Eligibility Filters for Active Verified College Students
  // ============================================================================
  describe('Hard Eligibility Filters', () => {
    it('Never recommends the requesting student to themselves', async () => {
      const res = await request(app)
        .get('/api/skills/recommendations')
        .set('Authorization', `Bearer ${studentToken}`);
      expect(res.status).toBe(200);
      const selfMatch = res.body.data.find((m) => m.student.id === studentId);
      expect(selfMatch).toBeUndefined();
    });

    it('Never recommends unverified or pending students (Sneha Gupta)', async () => {
      const res = await request(app)
        .get('/api/skills/recommendations')
        .set('Authorization', `Bearer ${studentToken}`);
      expect(res.status).toBe(200);
      const pendingMatch = res.body.data.find((m) => m.student.id === snehaPendingId);
      expect(pendingMatch).toBeUndefined();
    });

    it('Never recommends suspended users', async () => {
      // Temporarily create a suspended user with offered skills
      const tempSkill = await prisma.skill.findFirst();

      const suspendedUser = await prisma.user.create({
        data: {
          fullName: 'Suspended Student',
          email: 'suspended.test@apex.edu',
          passwordHash: 'dummy',
          role: 'STUDENT',
          isVerified: true,
          verificationStatus: 'APPROVED',
          isSuspended: true,
          profile: {
            create: {
              department: 'Computer Science',
              year: '3rd Year',
              skills: {
                create: {
                  skillId: tempSkill.id,
                  type: 'TEACH',
                  proficiency: 'ADVANCED',
                  description: 'Suspended student teaching React',
                },
              },
            },
          },
        },
      });

      const res = await request(app)
        .get('/api/skills/recommendations?q=React')
        .set('Authorization', `Bearer ${studentToken}`);
      expect(res.status).toBe(200);

      const suspendedMatch = res.body.data.find((m) => m.student.id === suspendedUser.id);
      expect(suspendedMatch).toBeUndefined();

      // Clean up
      await prisma.user.delete({ where: { id: suspendedUser.id } });
    });

    it('Never recommends platform administrators or staff accounts', async () => {
      const res = await request(app)
        .get('/api/skills/recommendations')
        .set('Authorization', `Bearer ${studentToken}`);
      expect(res.status).toBe(200);
      const adminMatch = res.body.data.find((m) => m.student.id === adminId);
      expect(adminMatch).toBeUndefined();
    });

    it('Excludes blocked users from peer recommendations', async () => {
      // Aarav blocks Priya temporarily
      const blockRecord = await prisma.blockedUser.create({
        data: {
          blockerId: studentId,
          blockedId: priyaId,
        },
      });

      const res = await request(app)
        .get('/api/skills/recommendations?q=Flutter')
        .set('Authorization', `Bearer ${studentToken}`);
      expect(res.status).toBe(200);

      const blockedMatch = res.body.data.find((m) => m.student.id === priyaId);
      expect(blockedMatch).toBeUndefined();

      // Unblock Priya
      await prisma.blockedUser.delete({ where: { id: blockRecord.id } });

      // Now Priya should reappear
      const resAfterUnblock = await request(app)
        .get('/api/skills/recommendations?q=Flutter')
        .set('Authorization', `Bearer ${studentToken}`);
      expect(resAfterUnblock.status).toBe(200);
      const priyaMatch = resAfterUnblock.body.data.find((m) => m.student.id === priyaId);
      expect(priyaMatch).toBeDefined();
    });
  });

  // ============================================================================
  // 5. Semantic Relevance, Reciprocal Swap Ranking & Explanation Grounds
  // ============================================================================
  describe('Semantic Ranking, Two-Way Compatibility & Truthful Explanations', () => {
    it('Ranks candidates with semantic relevance and reciprocal swap potential highest', async () => {
      // Aarav teaches React.js and wants Flutter. Priya teaches Flutter and wants React.js!
      const res = await request(app)
        .get('/api/skills/recommendations?q=Cross-platform+mobile+apps+with+Flutter')
        .set('Authorization', `Bearer ${studentToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThan(0);

      const topPeer = res.body.data[0];
      expect(topPeer.student.email).toBe('priya.patel@apex.edu');
      expect(topPeer.hasComplementaryMatch).toBe(true);
      expect(topPeer.matchPercentage).toBeGreaterThanOrEqual(50);
      expect(topPeer.matchReason).toContain('Flutter');
      // Verified truthful explanation mentions real reciprocal skill
      expect(topPeer.matchReason).toContain('React.js');
    });

    it('Constructs explanations strictly based on real profile data (no fabricated stats)', async () => {
      const res = await request(app)
        .get('/api/skills/recommendations?q=Python+Data+Science')
        .set('Authorization', `Bearer ${studentToken}`);
      expect(res.status).toBe(200);

      const ananyaMatch = res.body.data.find((m) => m.student.email === 'ananya.singh@apex.edu');
      expect(ananyaMatch).toBeDefined();
      expect(ananyaMatch.student.department).toBe('Data Science & AI');
      expect(ananyaMatch.bestMatchedSkill.name).toContain('Python');
      // Real karma score reflection
      expect(ananyaMatch.student.karmaScore).toBe(4.9);
    });

    it('Supports query by learning goal when no explicit skill name is typed', async () => {
      const res = await request(app)
        .get('/api/skills/recommendations?q=Need+help+prototyping+UI+design+systems+and+wireframes')
        .set('Authorization', `Bearer ${studentToken}`);
      expect(res.status).toBe(200);

      // Rohit Verma teaches Figma UI/UX Design
      const rohitMatch = res.body.data.find((m) => m.student.email === 'rohit.verma@apex.edu');
      expect(rohitMatch).toBeDefined();
      expect(rohitMatch.bestMatchedSkill.name).toBe('Figma UI/UX Design');
    });
  });

  // ============================================================================
  // 6. Working Keyword/Category Matching Fallback Behavior
  // ============================================================================
  describe('Keyword & Category Matching Fallback Behavior', () => {
    it('Provides accurate keyword matching when AI provider is offline or returns null', async () => {
      const originalProvider = process.env.AI_EMBEDDING_PROVIDER;
      try {
        // Disable AI provider to force keyword/category fallback mode
        process.env.AI_EMBEDDING_PROVIDER = 'none';

        const res = await request(app)
          .get('/api/skills/recommendations?q=Flutter')
          .set('Authorization', `Bearer ${studentToken}`);

        expect(res.status).toBe(200);
        expect(res.body.data.length).toBeGreaterThan(0);

        // Even with AI disabled, Priya (who offers Flutter) must be found via keyword match
        const priya = res.body.data.find((m) => m.student.email === 'priya.patel@apex.edu');
        expect(priya).toBeDefined();
        expect(priya.isFallback).toBe(true);
        expect(priya.bestMatchedSkill.name).toBe('Flutter');
      } finally {
        process.env.AI_EMBEDDING_PROVIDER = originalProvider;
      }
    });

    it('Standard skill discovery (/api/skills/discover) continues working when AI is unavailable', async () => {
      const originalProvider = process.env.AI_EMBEDDING_PROVIDER;
      try {
        process.env.AI_EMBEDDING_PROVIDER = 'none';

        const res = await request(app).get('/api/skills/discover?q=Flutter&type=TEACH');
        expect(res.status).toBe(200);
        expect(res.body.data.items).toBeInstanceOf(Array);
        expect(res.body.data.items.length).toBeGreaterThan(0);

        const flutterItem = res.body.data.items.find((item) => item.skill.name === 'Flutter');
        expect(flutterItem).toBeDefined();
      } finally {
        process.env.AI_EMBEDDING_PROVIDER = originalProvider;
      }
    });
  });

  // ============================================================================
  // 7. Security: AI Does Not Bypass Authorization Or Auto-Approve Requests
  // ============================================================================
  describe('Authorization & Request Safety', () => {
    it('Unauthenticated requests to /api/skills/recommendations are blocked (401)', async () => {
      const res = await request(app).get('/api/skills/recommendations?q=React');
      expect(res.status).toBe(401);
    });

    it('AI recommendation endpoint does not create or approve any exchange requests', async () => {
      const initialUserRequests = await prisma.exchangeRequest.count({
        where: { senderId: studentId },
      });

      await request(app)
        .get('/api/skills/recommendations?q=Flutter')
        .set('Authorization', `Bearer ${studentToken}`);

      const finalUserRequests = await prisma.exchangeRequest.count({
        where: { senderId: studentId },
      });
      expect(finalUserRequests).toBe(initialUserRequests);
    });
  });
});

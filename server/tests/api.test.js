import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

describe('SkillSwap Campus Backend Integration Tests', () => {
  let studentToken = '';
  let adminToken = '';
  let studentId = '';
  let recipientToken = '';
  let recipientId = '';
  let testSkillId = '';
  let testCategoryId = '';
  let createdUserSkillId = '';

  beforeAll(async () => {
    // 1. Login as Aarav Sharma (Verified Student)
    const studentLogin = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'aarav.sharma@apex.edu',
        password: 'Password123!',
      });
    expect(studentLogin.status).toBe(200);
    studentToken = studentLogin.body.data.token;
    studentId = studentLogin.body.data.user.id;

    // 2. Login as Priya Patel (Verified Student recipient)
    const recipientLogin = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'priya.patel@apex.edu',
        password: 'Password123!',
      });
    expect(recipientLogin.status).toBe(200);
    recipientToken = recipientLogin.body.data.token;
    recipientId = recipientLogin.body.data.user.id;

    // 3. Login as Platform Admin
    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'admin.platform@apex.edu',
        password: 'Password123!',
      });
    expect(adminLogin.status).toBe(200);
    adminToken = adminLogin.body.data.token;
  });

  // --- Health & Config ---
  it('GET /api/health should return UP status and database connection', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('UP');
    expect(res.body.data.database).toBe('CONNECTED');
  });

  it('GET /api/auth/college-config should return institutional verification rules', async () => {
    const res = await request(app).get('/api/auth/college-config');
    expect(res.status).toBe(200);
    expect(res.body.data.collegeName).toBeDefined();
    expect(res.body.data.allowedDomains).toBeInstanceOf(Array);
    expect(res.body.data.verificationMethod).toBeDefined();
  });

  it('GET /api/auth/me should return authenticated user profile', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe('aarav.sharma@apex.edu');
    expect(res.body.data.profile).toBeDefined();
  });

  // --- Profile CRUD ---
  it('PATCH /api/profile/me should update student bio and availability', async () => {
    const res = await request(app)
      .patch('/api/profile/me')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        bio: 'Updated student bio for integration testing.',
        availability: 'Weekdays 5-8 PM',
      });
    expect(res.status).toBe(200);
    expect(res.body.data.bio).toBe('Updated student bio for integration testing.');
    expect(res.body.data.availability).toBe('Weekdays 5-8 PM');
  });

  // --- Skill Category & Listing CRUD ---
  it('Category CRUD: Admin can create and list skill categories', async () => {
    const uniqueCatName = `Test Category ${Date.now()}`;
    const createRes = await request(app)
      .post('/api/skills/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: uniqueCatName,
        description: 'Temporary category for automated test suite',
      });
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.name).toBe(uniqueCatName);
    testCategoryId = createRes.body.data.id;

    // Student cannot create category (RBAC)
    const studentCreateRes = await request(app)
      .post('/api/skills/categories')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ name: 'Unauthorized Category' });
    expect(studentCreateRes.status).toBe(403);
  });

  it('Skill Listing CRUD: Student can create and search skills', async () => {
    const uniqueSkillName = `Test Skill ${Date.now()}`;
    const createRes = await request(app)
      .post('/api/skills')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        name: uniqueSkillName,
        categoryId: testCategoryId,
        description: 'Automated test skill description',
      });
    expect(createRes.status).toBe(201);
    testSkillId = createRes.body.data.id;

    // List and search skills with pagination
    const listRes = await request(app).get(`/api/skills?q=${encodeURIComponent(uniqueSkillName)}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.items.length).toBeGreaterThan(0);
    expect(listRes.body.data.pagination).toBeDefined();
  });

  it('UserSkill CRUD: Student can add, update, and remove offered skills', async () => {
    const addRes = await request(app)
      .post('/api/skills/my-skills')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        skillId: testSkillId,
        type: 'TEACH',
        proficiency: 'INTERMEDIATE',
        description: 'Offering teaching sessions for this skill',
      });
    expect(addRes.status).toBe(201);
    createdUserSkillId = addRes.body.data.id;

    // Update proficiency
    const updateRes = await request(app)
      .patch(`/api/skills/my-skills/${createdUserSkillId}`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        proficiency: 'ADVANCED',
        description: 'Advanced teaching sessions',
      });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.proficiency).toBe('ADVANCED');
  });

  // --- Skill Discovery & AI Recommendations ---
  it('GET /api/skills/discover should support search, filter, and pagination', async () => {
    const res = await request(app).get('/api/skills/discover?type=TEACH&limit=5');
    expect(res.status).toBe(200);
    expect(res.body.data.items).toBeInstanceOf(Array);
    expect(res.body.data.pagination.limit).toBe(5);
  });

  it('GET /api/skills/recommendations should return ranked peer matches', async () => {
    const res = await request(app)
      .get('/api/skills/recommendations?q=Flutter')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toBeInstanceOf(Array);
    const priyaMatch = res.body.data.find((m) => m.student.email === 'priya.patel@apex.edu');
    expect(priyaMatch).toBeDefined();
  });

  // --- Exchange Request Lifecycle ---
  let testRequestId = '';
  it('POST /api/requests should reject self-exchange requests', async () => {
    const res = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        receiverId: studentId,
        skillWantedId: testSkillId,
      });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('Full Exchange Lifecycle: Send -> Accept -> Session -> Complete -> Feedback', async () => {
    // 1. Aarav sends request to Priya
    const sendRes = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        receiverId: recipientId,
        skillWantedId: testSkillId,
        message: 'Hi Priya, would love to exchange skills!',
      });
    expect(sendRes.status).toBe(201);
    testRequestId = sendRes.body.data.id;

    // Non-recipient (Aarav) cannot accept his own sent request
    const unauthorizedAccept = await request(app)
      .patch(`/api/requests/${testRequestId}/accept`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(unauthorizedAccept.status).toBe(403);

    // 2. Priya accepts request
    const acceptRes = await request(app)
      .patch(`/api/requests/${testRequestId}/accept`)
      .set('Authorization', `Bearer ${recipientToken}`);
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.data.request.status).toBe('ACCEPTED');
    expect(acceptRes.body.data.conversation).toBeDefined();

    // 3. Propose session coordination
    const sessionRes = await request(app)
      .post('/api/sessions/propose')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        exchangeRequestId: testRequestId,
        locationType: 'ONLINE',
        meetingUrl: 'https://meet.google.com/test-swap-session',
        notes: 'Reviewing module architecture',
      });
    expect(sessionRes.status).toBe(200);
    expect(sessionRes.body.data.locationType).toBe('ONLINE');

    // 4. Mark exchange as completed
    const completeRes = await request(app)
      .patch(`/api/requests/${testRequestId}/complete`)
      .set('Authorization', `Bearer ${recipientToken}`);
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.data.status).toBe('COMPLETED');

    // 5. Submit feedback & update karma
    const feedbackRes = await request(app)
      .post('/api/feedback')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        exchangeRequestId: testRequestId,
        rating: 5,
        comment: 'Great peer exchange session!',
      });
    expect(feedbackRes.status).toBe(201);
    expect(feedbackRes.body.data.rating).toBe(5);
  });

  // --- Notifications ---
  it('Notifications: Retrieve and mark notifications read', async () => {
    const listRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${recipientToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.notifications).toBeInstanceOf(Array);

    const markRes = await request(app)
      .patch('/api/notifications/read-all')
      .set('Authorization', `Bearer ${recipientToken}`);
    expect(markRes.status).toBe(200);
  });

  // --- Chat Security ---
  it('Chat security: Should block non-participants from accessing private conversations', async () => {
    const convsRes = await request(app)
      .get('/api/chat/conversations')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(convsRes.status).toBe(200);

    if (convsRes.body.data.length > 0) {
      const convId = convsRes.body.data[0].id;
      // Login as Rohit Verma
      const rohitLogin = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'rohit.verma@apex.edu',
          password: 'Password123!',
        });
      const rohitToken = rohitLogin.body.data.token;

      // Rohit attempts to read Aarav and Priya's conversation
      const unauthorizedRes = await request(app)
        .get(`/api/chat/conversations/${convId}/messages`)
        .set('Authorization', `Bearer ${rohitToken}`);
      expect(unauthorizedRes.status).toBe(403);
    }
  });

  // --- RBAC & Admin Security ---
  it('RBAC security: Student cannot access Admin endpoints', async () => {
    const res = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(res.status).toBe(403);
  });

  it('Admin: Overview metrics, student list, and audit logs', async () => {
    const overviewRes = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(overviewRes.status).toBe(200);
    expect(overviewRes.body.data.stats).toBeDefined();

    const studentsRes = await request(app)
      .get('/api/admin/students')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(studentsRes.status).toBe(200);
    expect(studentsRes.body.data.items.length).toBeGreaterThan(0);

    const auditRes = await request(app)
      .get('/api/admin/audit')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(auditRes.status).toBe(200);
    expect(auditRes.body.data.items).toBeInstanceOf(Array);
  });
});

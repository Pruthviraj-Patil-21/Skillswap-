import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

describe('Student Journey & Edge Cases Integration Tests', () => {
  let studentAToken;
  let studentAId;
  let studentBToken;
  let studentBId;
  let thirdPartyToken;
  let thirdPartyId;

  let testSkillId;
  let activeExchangeId;

  beforeAll(async () => {
    // 1. Authenticate Student A (Aarav Sharma)
    const resA = await request(app)
      .post('/api/auth/login')
      .send({ email: 'aarav.sharma@apex.edu', password: 'Password123!' });
    expect(resA.status).toBe(200);
    studentAToken = resA.body.data.token;
    studentAId = resA.body.data.user.id;

    // 2. Authenticate Student B (Priya Patel)
    const resB = await request(app)
      .post('/api/auth/login')
      .send({ email: 'priya.patel@apex.edu', password: 'Password123!' });
    expect(resB.status).toBe(200);
    studentBToken = resB.body.data.token;
    studentBId = resB.body.data.user.id;

    // 3. Authenticate Third-Party Student (Rohit Verma)
    const resC = await request(app)
      .post('/api/auth/login')
      .send({ email: 'rohit.verma@apex.edu', password: 'Password123!' });
    expect(resC.status).toBe(200);
    thirdPartyToken = resC.body.data.token;
    thirdPartyId = resC.body.data.user.id;

    // Get a valid skill for testing
    const skill = await prisma.skill.findFirst();
    expect(skill).toBeDefined();
    testSkillId = skill.id;
  });

  describe('Authentication & Input Validation Edge Cases', () => {
    it('Rejects registration with invalid email format (400 Bad Request)', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          fullName: 'Invalid Student',
          email: 'not-an-email',
          password: 'Password123!',
          department: 'Computer Science',
          year: '2nd Year',
        });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('Rejects registration with missing required fields (400 Bad Request)', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          fullName: 'Incomplete Student',
          // missing email and password
        });
      expect(res.status).toBe(400);
      expect(res.body.errors).toBeDefined();
    });

    it('Rejects duplicate student registration with existing email (409 Conflict)', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          fullName: 'Duplicate Aarav',
          email: 'aarav.sharma@apex.edu',
          password: 'NewPassword123!',
          department: 'Computer Science',
          year: '3rd Year',
        });
      expect(res.status).toBe(409);
      expect(res.body.message).toContain('already exists');
    });

    it('Rejects login with incorrect password (401 Unauthorized)', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'aarav.sharma@apex.edu',
          password: 'WrongPassword!',
        });
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('Rejects requests with malformed or tampered JWT token (401 Unauthorized)', async () => {
      const res = await request(app)
        .get('/api/profile/me')
        .set('Authorization', 'Bearer invalid_tampered_token_xyz');
      expect(res.status).toBe(401);
      expect(res.body.message).toContain('Invalid authentication token');
    });
  });

  describe('Profile Management & IDOR Protection', () => {
    it('Allows authenticated student to update their own profile details', async () => {
      const res = await request(app)
        .patch('/api/profile/me')
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({
          bio: 'Passionate developer interested in open-source systems.',
          availability: 'Weekdays after 5 PM, weekends anytime',
        });
      expect(res.status).toBe(200);
      expect(res.body.data.bio).toBe('Passionate developer interested in open-source systems.');
    });

    it('Blocks unauthenticated profile updates with 401', async () => {
      const res = await request(app)
        .patch('/api/profile/me')
        .send({ bio: 'Unauthorized update' });
      expect(res.status).toBe(401);
    });

    it('Allows fetching a public student profile while hiding private password/salt data', async () => {
      const res = await request(app)
        .get(`/api/profile/student/${studentBId}`)
        .set('Authorization', `Bearer ${studentAToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.fullName).toBe('Priya Patel');
      expect(res.body.data.passwordHash).toBeUndefined();
    });
  });

  describe('Skills Creation & Offering Edge Cases', () => {
    it('Rejects adding a UserSkill for a non-existent skill ID (404 Not Found)', async () => {
      const fakeUuid = '00000000-0000-0000-0000-000000000000';
      const res = await request(app)
        .post('/api/skills/my-skills')
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({
          skillId: fakeUuid,
          type: 'TEACH',
          proficiency: 'ADVANCED',
        });
      expect(res.status).toBe(404);
      expect(res.body.message).toContain('not found');
    });

    it('Allows student to add and update a skill offering with description', async () => {
      const res = await request(app)
        .post('/api/skills/my-skills')
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({
          skillId: testSkillId,
          type: 'TEACH',
          proficiency: 'INTERMEDIATE',
          description: 'Experienced with hands-on projects and problem solving.',
        });
      expect([200, 201]).toContain(res.status);
      expect(res.body.data.skillId).toBe(testSkillId);

      const userSkillId = res.body.data.id;

      // Update proficiency
      const updateRes = await request(app)
        .patch(`/api/skills/my-skills/${userSkillId}`)
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({
          proficiency: 'ADVANCED',
          description: 'Updated advanced hands-on coaching.',
        });
      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.proficiency).toBe('ADVANCED');
    });
  });

  describe('Exchange Request Lifecycle & Anti-Abuse Checks', () => {
    it('Blocks student from sending a skill exchange request to themselves (400 Bad Request)', async () => {
      const res = await request(app)
        .post('/api/requests')
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({
          receiverId: studentAId,
          skillWantedId: testSkillId,
        });
      expect(res.status).toBe(400);
      expect(res.body.message).toContain('cannot send a skill exchange request to yourself');
    });

    it('Blocks sending request to a non-existent receiver (404 Not Found)', async () => {
      const fakeId = '00000000-0000-0000-0000-000000000000';
      const res = await request(app)
        .post('/api/requests')
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({
          receiverId: fakeId,
          skillWantedId: testSkillId,
        });
      expect(res.status).toBe(404);
    });

    it('Successfully sends an exchange request from Student A to Student B', async () => {
      const res = await request(app)
        .post('/api/requests')
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({
          receiverId: studentBId,
          skillWantedId: testSkillId,
          message: 'Hi Priya, I would love to learn this skill and can share React tips in return!',
        });
      expect(res.status).toBe(201);
      expect(res.body.data.status).toBe('PENDING');
      activeExchangeId = res.body.data.id;
    });

    it('Blocks duplicate exchange request between same students for same skill (409 Conflict)', async () => {
      const res = await request(app)
        .post('/api/requests')
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({
          receiverId: studentBId,
          skillWantedId: testSkillId,
          message: 'Duplicate request attempt.',
        });
      expect(res.status).toBe(409);
      expect(res.body.message).toContain('already have an active exchange request');
    });

    it('Forbids third-party student from accepting the request (403 Forbidden)', async () => {
      const res = await request(app)
        .patch(`/api/requests/${activeExchangeId}/accept`)
        .set('Authorization', `Bearer ${thirdPartyToken}`);
      expect(res.status).toBe(403);
      expect(res.body.message).toContain('Only the intended recipient can accept');
    });

    it('Forbids third-party student from cancelling the request (403 Forbidden)', async () => {
      const res = await request(app)
        .patch(`/api/requests/${activeExchangeId}/cancel`)
        .set('Authorization', `Bearer ${thirdPartyToken}`)
        .send({ reason: 'Malicious cancellation' });
      expect(res.status).toBe(403);
    });

    it('Allows recipient (Student B) to accept the request, unlocking chat', async () => {
      const res = await request(app)
        .patch(`/api/requests/${activeExchangeId}/accept`)
        .set('Authorization', `Bearer ${studentBToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.request.status).toBe('ACCEPTED');
      expect(res.body.data.conversation).toBeDefined();
    });

    it('Blocks accepting an already ACCEPTED request (400 Bad Request)', async () => {
      const res = await request(app)
        .patch(`/api/requests/${activeExchangeId}/accept`)
        .set('Authorization', `Bearer ${studentBToken}`);
      expect(res.status).toBe(400);
      expect(res.body.message).toContain('Cannot accept request in');
    });
  });

  describe('Session Coordination & Status Transitions', () => {
    it('Forbids third-party student from proposing a session for this exchange (403 Forbidden)', async () => {
      const res = await request(app)
        .post('/api/sessions')
        .set('Authorization', `Bearer ${thirdPartyToken}`)
        .send({
          exchangeRequestId: activeExchangeId,
          locationType: 'ONLINE',
          meetingUrl: 'https://meet.google.com/abc-defg-hij',
        });
      expect(res.status).toBe(403);
    });

    it('Allows participating Student A to propose a session date and location', async () => {
      const res = await request(app)
        .post('/api/sessions')
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({
          exchangeRequestId: activeExchangeId,
          locationType: 'ONLINE',
          meetingUrl: 'https://meet.google.com/ssw-camp-xyz',
          notes: 'Let us connect on Thursday at 4 PM for 1 hour.',
        });
      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('PROPOSED');
      expect(res.body.data.locationType).toBe('ONLINE');
    });
  });

  describe('Completion Confirmation & Reciprocal Feedback Workflow', () => {
    it('Forbids submitting feedback before exchange is COMPLETED (400 Bad Request)', async () => {
      const res = await request(app)
        .post('/api/feedback')
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({
          exchangeRequestId: activeExchangeId,
          rating: 5,
          comment: 'Great peer learning session!',
        });
      expect(res.status).toBe(400);
      expect(res.body.message).toContain('once the exchange has been confirmed as COMPLETED');
    });

    it('Allows participating student to mark exchange as COMPLETED', async () => {
      const res = await request(app)
        .patch(`/api/requests/${activeExchangeId}/complete`)
        .set('Authorization', `Bearer ${studentBToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('COMPLETED');
    });

    it('Allows participating Student A to submit eligible 5-star feedback', async () => {
      const res = await request(app)
        .post('/api/feedback')
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({
          exchangeRequestId: activeExchangeId,
          rating: 5,
          comment: 'Super helpful explanation of core concepts. Highly recommended!',
        });
      expect(res.status).toBe(201);
      expect(res.body.data.rating).toBe(5);
    });

    it('Prevents duplicate feedback submission from the same student for the same exchange (409 Conflict)', async () => {
      const res = await request(app)
        .post('/api/feedback')
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({
          exchangeRequestId: activeExchangeId,
          rating: 4,
          comment: 'Duplicate review attempt.',
        });
      expect(res.status).toBe(409);
      expect(res.body.message).toContain('already submitted feedback');
    });

    it('Forbids third-party student from submitting feedback on this exchange (403 Forbidden)', async () => {
      const res = await request(app)
        .post('/api/feedback')
        .set('Authorization', `Bearer ${thirdPartyToken}`)
        .send({
          exchangeRequestId: activeExchangeId,
          rating: 5,
          comment: 'Impersonated review.',
        });
      expect(res.status).toBe(403);
    });
  });

  describe('User Reporting & Blocking Controls', () => {
    it('Rejects a student from reporting themselves (400 Bad Request)', async () => {
      const res = await request(app)
        .post('/api/profile/report')
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({
          reportedUserId: studentAId,
          reason: 'Self report attempt',
        });
      expect(res.status).toBe(400);
      expect(res.body.message).toContain('cannot report yourself');
    });

    it('Allows student to submit a report against another user with documented reasons', async () => {
      const res = await request(app)
        .post('/api/profile/report')
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({
          reportedUserId: thirdPartyId,
          reason: 'Spamming exchange requests repeatedly.',
          details: 'Sent 3 identical requests within 5 minutes.',
        });
      expect(res.status).toBe(201);
      expect(res.body.data.status).toBe('PENDING');
      expect(res.body.data.reportedUserId).toBe(thirdPartyId);
    });

    it('Rejects a student from blocking themselves (400 Bad Request)', async () => {
      const res = await request(app)
        .post(`/api/profile/block/${studentAId}`)
        .set('Authorization', `Bearer ${studentAToken}`);
      expect(res.status).toBe(400);
      expect(res.body.message).toContain('cannot block yourself');
    });

    it('Allows student to block a user, preventing future exchanges', async () => {
      const res = await request(app)
        .post(`/api/profile/block/${thirdPartyId}`)
        .set('Authorization', `Bearer ${studentAToken}`);
      expect(res.status).toBe(200);

      // Verify Student A cannot send exchange request to blocked user
      const reqRes = await request(app)
        .post('/api/requests')
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({
          receiverId: thirdPartyId,
          skillWantedId: testSkillId,
        });
      expect(reqRes.status).toBe(403);
      expect(reqRes.body.message).toContain('user preferences');

      // Unblock for clean state
      const unblockRes = await request(app)
        .delete(`/api/profile/block/${thirdPartyId}`)
        .set('Authorization', `Bearer ${studentAToken}`);
      expect(unblockRes.status).toBe(200);
    });
  });

  describe('Empty Results & Search Fallbacks', () => {
    it('Returns empty list structure when skill search yields zero results', async () => {
      const res = await request(app)
        .get('/api/skills/discover?q=NonExistentSkillQuery123456789')
        .set('Authorization', `Bearer ${studentAToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.items).toEqual([]);
      expect(res.body.data.pagination.total).toBe(0);
    });
  });
});

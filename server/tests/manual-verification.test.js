import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import fs from 'fs';
import path from 'path';
import app from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { PRIVATE_DOCUMENTS_DIR } from '../src/middlewares/verificationUpload.middleware.js';

describe('Manual College Verification System', () => {
  let platformAdminToken;
  let collegeAdminToken;
  let testCategory;
  let teacherUser;
  let teacherToken;
  let teacherSkill;

  // Mock valid PNG file buffer: 89 50 4E 47 0D 0A 1A 0A followed by minimal bytes
  const mockPngBuffer = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
    0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
    0x89, 0x00, 0x00, 0x00, 0x0a, 0x49, 0x44, 0x41,
    0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
    0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00,
    0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
    0x42, 0x60, 0x82,
  ]);

  const testTempDocPath = path.join(PRIVATE_DOCUMENTS_DIR, 'temp-test-id.png');

  beforeAll(async () => {
    // Write a test PNG fixture
    fs.writeFileSync(testTempDocPath, mockPngBuffer);

    // 1. Login Platform Admin
    const adminRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin.platform@apex.edu', password: 'Password123!' });
    expect(adminRes.status).toBe(200);
    platformAdminToken = adminRes.body.data.token;

    // 2. Login College Admin
    const collegeAdminRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin.college@apex.edu', password: 'Password123!' });
    expect(collegeAdminRes.status).toBe(200);
    collegeAdminToken = collegeAdminRes.body.data.token;

    // 3. Find or create a category and an approved teacher for exchange tests
    testCategory = await prisma.skillCategory.findFirst();
    if (!testCategory) {
      testCategory = await prisma.skillCategory.create({
        data: { name: 'Verification Testing Category', slug: 'verification-testing-category' },
      });
    }

    // Teacher student (already approved)
    const teacherEmail = `approved.teacher.${Date.now()}@college.edu`;
    const teacherReg = await request(app)
      .post('/api/auth/register')
      .send({
        fullName: 'Approved Teacher',
        email: teacherEmail,
        password: 'password123',
        department: 'Computer Science',
        year: '3rd Year',
        collegeId: `TCH-${Date.now()}`,
      });
    teacherToken = teacherReg.body.data.token;
    teacherUser = teacherReg.body.data.user;

    // Manually mark teacher approved in database for exchange receiver
    await prisma.user.update({
      where: { id: teacherUser.id },
      data: { isVerified: true, verificationStatus: 'APPROVED' },
    });

    const skillRes = await request(app)
      .post('/api/skills')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        name: `Skill ${Date.now()}`,
        categoryId: testCategory.id,
        proficiency: 'ADVANCED',
        type: 'TEACH',
        description: 'I can teach this verified skill',
      });
    teacherSkill = skillRes.body.data;
  });

  afterAll(async () => {
    if (fs.existsSync(testTempDocPath)) {
      try { fs.unlinkSync(testTempDocPath); } catch (e) {}
    }
  });

  describe('1. Registration with Any Email Provider & Initial Pending State', () => {
    it('allows registration using a Gmail address and uploads enrollment document', async () => {
      const gmailEmail = `student.gmail.${Date.now()}@gmail.com`;
      const res = await request(app)
        .post('/api/auth/register')
        .field('fullName', 'John Gmail')
        .field('email', gmailEmail)
        .field('password', 'password123')
        .field('department', 'Computer Science')
        .field('year', '2nd Year')
        .field('collegeId', 'STU-GMAIL-001')
        .field('collegeName', 'State University of Technology')
        .attach('document', testTempDocPath);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user).toBeDefined();
      expect(res.body.data.user.email).toBe(gmailEmail);
      expect(res.body.data.user.collegeName).toBe('State University of Technology');
      expect(res.body.data.user.isEmailVerified).toBe(true);
      expect(res.body.data.user.isVerified).toBe(false);
      expect(res.body.data.user.verificationStatus).toBe('PENDING');

      // Verify document is in private directory, not public static uploads
      const savedUser = await prisma.user.findUnique({
        where: { id: res.body.data.user.id },
      });
      expect(savedUser.studentIdCardUrl).toBeTruthy();
      const privateDocPath = path.join(PRIVATE_DOCUMENTS_DIR, savedUser.studentIdCardUrl);
      expect(fs.existsSync(privateDocPath)).toBe(true);
    });

    it('allows registration using an Outlook address and sets status to PENDING', async () => {
      const outlookEmail = `student.outlook.${Date.now()}@outlook.com`;
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          fullName: 'Alice Outlook',
          email: outlookEmail,
          password: 'password123',
          department: 'Information Technology',
          year: '1st Year',
          collegeId: 'STU-OUTLOOK-002',
          collegeName: 'National Engineering College',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.user.email).toBe(outlookEmail);
      expect(res.body.data.user.isVerified).toBe(false);
      expect(res.body.data.user.verificationStatus).toBe('PENDING');
    });

    it('allows registration using a Yahoo address', async () => {
      const yahooEmail = `student.yahoo.${Date.now()}@yahoo.com`;
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          fullName: 'Bob Yahoo',
          email: yahooEmail,
          password: 'password123',
          department: 'Mechanical Engineering',
          year: '4th Year',
          collegeId: 'STU-YAHOO-003',
          collegeName: 'City Arts College',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.user.verificationStatus).toBe('PENDING');
      expect(res.body.data.user.isVerified).toBe(false);
    });
  });

  describe('2. Community Restrictions on Unverified / Pending Students', () => {
    let pendingToken;
    let pendingUserId;

    beforeAll(async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          fullName: 'Pending Tester',
          email: `pending.student.${Date.now()}@gmail.com`,
          password: 'password123',
          department: 'Computer Science',
          year: '2nd Year',
          collegeId: `PEND-${Date.now()}`,
          collegeName: 'Polytechnic Institute',
        });
      pendingToken = res.body.data.token;
      pendingUserId = res.body.data.user.id;
    });

    it('forbids unverified student from creating an exchange request (403 Forbidden)', async () => {
      const res = await request(app)
        .post('/api/requests')
        .set('Authorization', `Bearer ${pendingToken}`)
        .send({
          receiverId: teacherUser.id,
          skillWantedId: teacherSkill.id,
          message: 'Can you teach me?',
        });

      expect(res.status).toBe(403);
      expect(res.body.message).toMatch(/verification/i);
    });

    it('forbids unverified student from creating a community post (403 Forbidden)', async () => {
      const res = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${pendingToken}`)
        .send({
          content: 'Hello campus! I am pending review.',
        });

      expect(res.status).toBe(403);
      expect(res.body.message).toMatch(/verification/i);
    });

    it('forbids unverified student from proposing a session (403 Forbidden)', async () => {
      const res = await request(app)
        .post('/api/sessions')
        .set('Authorization', `Bearer ${pendingToken}`)
        .send({
          exchangeId: '00000000-0000-0000-0000-000000000000',
          scheduledAt: new Date(Date.now() + 86400000).toISOString(),
          location: 'Library',
        });

      expect(res.status).toBe(403);
      expect(res.body.message).toMatch(/verification/i);
    });

    it('forbids unverified student from submitting feedback (403 Forbidden)', async () => {
      const res = await request(app)
        .post('/api/feedback')
        .set('Authorization', `Bearer ${pendingToken}`)
        .send({
          exchangeId: '00000000-0000-0000-0000-000000000000',
          rating: 5,
          comment: 'Great peer exchange!',
        });

      expect(res.status).toBe(403);
      expect(res.body.message).toMatch(/verification/i);
    });

    it('allows pending student to fetch their own profile with verification metadata', async () => {
      const res = await request(app)
        .get('/api/profile/me')
        .set('Authorization', `Bearer ${pendingToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.user.verificationStatus).toBe('PENDING');
      expect(res.body.data.user.isVerified).toBe(false);
      expect(res.body.data.user.collegeName).toBe('Polytechnic Institute');
      // Should not leak raw disk path
      expect(res.body.data.user.studentIdCardUrl).toBeUndefined();
    });
  });

  describe('3. Document Privacy, Safe Streaming, and RBAC', () => {
    let studentWithDocToken;
    let studentWithDocId;
    let otherStudentToken;

    beforeAll(async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .field('fullName', 'Doc Holder')
        .field('email', `doc.holder.${Date.now()}@gmail.com`)
        .field('password', 'password123')
        .field('department', 'Computer Science')
        .field('year', '2nd Year')
        .field('collegeId', `DOC-${Date.now()}`)
        .attach('document', testTempDocPath);

      studentWithDocToken = res.body.data.token;
      studentWithDocId = res.body.data.user.id;

      const other = await request(app)
        .post('/api/auth/register')
        .send({
          fullName: 'Other Student',
          email: `other.student.${Date.now()}@gmail.com`,
          password: 'password123',
          department: 'Computer Science',
          year: '1st Year',
          collegeId: `OTH-${Date.now()}`,
        });
      otherStudentToken = other.body.data.token;
    });

    it('blocks unauthenticated requests to view verification documents (401)', async () => {
      const res = await request(app).get(`/api/admin/students/${studentWithDocId}/verification-document`);
      expect(res.status).toBe(401);
    });

    it('blocks peer students from accessing another student document via admin route (403)', async () => {
      const res = await request(app)
        .get(`/api/admin/students/${studentWithDocId}/verification-document`)
        .set('Authorization', `Bearer ${otherStudentToken}`);

      expect(res.status).toBe(403);
    });

    it('allows COLLEGE_ADMIN to stream the student verification document with security headers', async () => {
      const res = await request(app)
        .get(`/api/admin/students/${studentWithDocId}/verification-document`)
        .set('Authorization', `Bearer ${collegeAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toMatch(/image\/png/);
      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(res.headers['content-security-policy']).toContain("default-src 'none'");
      expect(res.headers['content-security-policy']).toContain('sandbox');
      expect(res.body).toBeInstanceOf(Buffer);
      expect(res.body.length).toBeGreaterThan(0);
    });

    it('allows student to securely inspect their own uploaded document', async () => {
      const res = await request(app)
        .get('/api/profile/verification-document')
        .set('Authorization', `Bearer ${studentWithDocToken}`);

      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toMatch(/image\/png/);
      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(res.headers['content-security-policy']).toContain("default-src 'none'");
    });
  });

  describe('4. Administrative Approval and Access Unlocking', () => {
    let studentId;
    let studentToken;

    beforeAll(async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .field('fullName', 'To Be Approved')
        .field('email', `approve.me.${Date.now()}@gmail.com`)
        .field('password', 'password123')
        .field('department', 'Computer Science')
        .field('year', '2nd Year')
        .field('collegeId', `APP-${Date.now()}`)
        .attach('document', testTempDocPath);

      studentId = res.body.data.user.id;
      studentToken = res.body.data.token;
    });

    it('allows COLLEGE_ADMIN to approve the application and record review metadata', async () => {
      const res = await request(app)
        .patch(`/api/admin/students/${studentId}/verification`)
        .set('Authorization', `Bearer ${collegeAdminToken}`)
        .send({
          status: 'APPROVED',
          notes: 'Valid student ID verified for current academic year.',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.isVerified).toBe(true);
      expect(res.body.data.verificationStatus).toBe('APPROVED');
      expect(res.body.data.verificationReviewedAt).toBeDefined();
      expect(res.body.data.verificationReviewedById).toBeDefined();

      // Check notification created
      const notification = await prisma.notification.findFirst({
        where: { userId: studentId, type: 'VERIFICATION_UPDATE' },
      });
      expect(notification).toBeDefined();
      expect(notification.title).toMatch(/Approved/i);
    });

    it('unblocks community exchange requests after administrative approval', async () => {
      const res = await request(app)
        .post('/api/requests')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          receiverId: teacherUser.id,
          skillWantedId: teacherSkill.id,
          message: 'Hello teacher, I am now verified!',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('PENDING');
    });
  });

  describe('5. Administrative Rejection & Student Resubmission Flow', () => {
    let rejectedStudentId;
    let rejectedStudentToken;

    beforeAll(async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .field('fullName', 'To Be Rejected')
        .field('email', `reject.me.${Date.now()}@gmail.com`)
        .field('password', 'password123')
        .field('department', 'Computer Science')
        .field('year', '2nd Year')
        .field('collegeId', `REJ-${Date.now()}`)
        .attach('document', testTempDocPath);

      rejectedStudentId = res.body.data.user.id;
      rejectedStudentToken = res.body.data.token;
    });

    it('allows admin to reject the application with specific notes', async () => {
      const res = await request(app)
        .patch(`/api/admin/students/${rejectedStudentId}/verification`)
        .set('Authorization', `Bearer ${collegeAdminToken}`)
        .send({
          status: 'REJECTED',
          notes: 'Student ID photo is blurry and expiry date is cut off. Please re-upload.',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.isVerified).toBe(false);
      expect(res.body.data.verificationStatus).toBe('REJECTED');
      expect(res.body.data.verificationNotes).toMatch(/blurry/i);
    });

    it('student profile shows REJECTED status with administrator feedback notes', async () => {
      const res = await request(app)
        .get('/api/profile/me')
        .set('Authorization', `Bearer ${rejectedStudentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.user.verificationStatus).toBe('REJECTED');
      expect(res.body.data.user.verificationNotes).toMatch(/blurry/i);
    });

    it('allows student to resubmit with a clear document, resetting status to PENDING', async () => {
      const res = await request(app)
        .post('/api/profile/verification-document')
        .set('Authorization', `Bearer ${rejectedStudentToken}`)
        .field('collegeName', 'Corrected University Name')
        .attach('document', testTempDocPath);

      expect(res.status).toBe(200);
      expect(res.body.data.verificationStatus).toBe('PENDING');
      expect(res.body.data.isVerified).toBe(false);
      expect(res.body.data.collegeName).toBe('Corrected University Name');

      // Verify DB status
      const updatedUser = await prisma.user.findUnique({
        where: { id: rejectedStudentId },
      });
      expect(updatedUser.verificationStatus).toBe('PENDING');
      expect(updatedUser.verificationNotes).toBeNull();
      expect(updatedUser.verificationSubmittedAt).toBeDefined();
    });
  });

  describe('6. Document Retention & Purge', () => {
    let studentId;

    beforeAll(async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .field('fullName', 'Retention Student')
        .field('email', `retention.${Date.now()}@gmail.com`)
        .field('password', 'password123')
        .field('department', 'Computer Science')
        .field('year', '2nd Year')
        .field('collegeId', `RET-${Date.now()}`)
        .attach('document', testTempDocPath);

      studentId = res.body.data.user.id;
    });

    it('allows authorized admin to delete a single verification document', async () => {
      const userBefore = await prisma.user.findUnique({ where: { id: studentId } });
      const filename = userBefore.studentIdCardUrl;
      const docPath = path.join(PRIVATE_DOCUMENTS_DIR, filename);
      expect(fs.existsSync(docPath)).toBe(true);

      const res = await request(app)
        .delete(`/api/admin/students/${studentId}/verification-document`)
        .set('Authorization', `Bearer ${collegeAdminToken}`);

      expect(res.status).toBe(200);

      // Verify file deleted and DB set to null
      expect(fs.existsSync(docPath)).toBe(false);
      const userAfter = await prisma.user.findUnique({ where: { id: studentId } });
      expect(userAfter.studentIdCardUrl).toBeNull();
    });

    it('allows PLATFORM_ADMIN to run bulk retention cleanup', async () => {
      const res = await request(app)
        .post('/api/admin/verification-documents/cleanup')
        .set('Authorization', `Bearer ${platformAdminToken}`)
        .send({ daysOld: 0, onlyApproved: false });

      expect(res.status).toBe(200);
      expect(res.body.data.purgedCount).toBeDefined();
    });
  });
});

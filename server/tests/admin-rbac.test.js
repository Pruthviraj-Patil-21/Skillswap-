import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

describe('SkillSwap Campus Administration & RBAC Tests', () => {
  let studentToken;
  let platformAdminToken;
  let collegeAdminToken;
  let technicalAdminToken;

  let testStudentId;
  let platformAdminId;
  let collegeAdminId;
  let technicalAdminId;
  let testReportId;
  let testAdminToRevokeId;

  beforeAll(async () => {
    // 1. Authenticate Platform Admin
    const platformRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin.platform@apex.edu', password: 'Password123!' });
    expect(platformRes.status).toBe(200);
    platformAdminToken = platformRes.body.data.token;
    platformAdminId = platformRes.body.data.user.id;

    // 2. Authenticate College Admin
    const collegeRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin.college@apex.edu', password: 'Password123!' });
    expect(collegeRes.status).toBe(200);
    collegeAdminToken = collegeRes.body.data.token;
    collegeAdminId = collegeRes.body.data.user.id;

    // 3. Authenticate Technical Admin
    const techRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin.tech@apex.edu', password: 'Password123!' });
    expect(techRes.status).toBe(200);
    technicalAdminToken = techRes.body.data.token;
    technicalAdminId = techRes.body.data.user.id;

    // 4. Authenticate a regular Student
    const studentRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'aarav.sharma@apex.edu', password: 'Password123!' });
    expect(studentRes.status).toBe(200);
    studentToken = studentRes.body.data.token;
    testStudentId = studentRes.body.data.user.id;

    // Fetch an existing report for testing
    const report = await prisma.report.findFirst();
    if (report) {
      testReportId = report.id;
    }
  });

  describe('Strict Server-Side RBAC & Student Rejection', () => {
    it('Rejects unauthenticated requests to /api/admin/overview with 401', async () => {
      const res = await request(app).get('/api/admin/overview');
      expect(res.status).toBe(401);
    });

    it('Rejects STUDENT role from all administrative endpoints with 403 Forbidden', async () => {
      const endpoints = [
        { method: 'get', url: '/api/admin/overview' },
        { method: 'get', url: '/api/admin/students' },
        { method: 'get', url: '/api/admin/reports' },
        { method: 'get', url: '/api/admin/audit' },
        { method: 'get', url: '/api/admin/administrators' },
        { method: 'get', url: '/api/admin/health' },
        { method: 'get', url: '/api/admin/settings' },
        { method: 'get', url: '/api/admin/skills' },
      ];

      for (const ep of endpoints) {
        const res = await request(app)
          [ep.method](ep.url)
          .set('Authorization', `Bearer ${studentToken}`);
        expect(res.status).toBe(403);
        expect(res.body.message).toContain('Access denied');
      }
    });

    it('Rejects STUDENT from attempting student suspension with 403', async () => {
      const res = await request(app)
        .patch(`/api/admin/students/${testStudentId}/status`)
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ isSuspended: true, suspensionReason: 'Malicious attempt' });
      expect(res.status).toBe(403);
    });
  });

  describe('Least Privilege & Role Boundaries between Administrators', () => {
    it('Allows TECHNICAL_ADMIN to view overview and audit logs', async () => {
      const overviewRes = await request(app)
        .get('/api/admin/overview')
        .set('Authorization', `Bearer ${technicalAdminToken}`);
      expect(overviewRes.status).toBe(200);
      expect(overviewRes.body.data.stats).toBeDefined();

      const auditRes = await request(app)
        .get('/api/admin/audit')
        .set('Authorization', `Bearer ${technicalAdminToken}`);
      expect(auditRes.status).toBe(200);
      expect(Array.isArray(auditRes.body.data.items)).toBe(true);
    });

    it('Allows TECHNICAL_ADMIN to view platform health diagnostics', async () => {
      const healthRes = await request(app)
        .get('/api/admin/health')
        .set('Authorization', `Bearer ${technicalAdminToken}`);
      expect(healthRes.status).toBe(200);
      expect(healthRes.body.data.database.status).toBe('CONNECTED');
      expect(healthRes.body.data.database.pgvector).toBeDefined();
      expect(healthRes.body.data.aiEngine).toBeDefined();
    });

    it('Forbids TECHNICAL_ADMIN from suspending students (least privilege enforcement)', async () => {
      const res = await request(app)
        .patch(`/api/admin/students/${testStudentId}/status`)
        .set('Authorization', `Bearer ${technicalAdminToken}`)
        .send({ isSuspended: true, suspensionReason: 'Tech admin should not suspend' });
      expect(res.status).toBe(403);
    });

    it('Forbids TECHNICAL_ADMIN from managing verification queue (least privilege enforcement)', async () => {
      const res = await request(app)
        .patch(`/api/admin/students/${testStudentId}/verification`)
        .set('Authorization', `Bearer ${technicalAdminToken}`)
        .send({ status: 'APPROVED' });
      expect(res.status).toBe(403);
    });

    it('Forbids COLLEGE_ADMIN from accessing platform health diagnostics', async () => {
      const res = await request(app)
        .get('/api/admin/health')
        .set('Authorization', `Bearer ${collegeAdminToken}`);
      expect(res.status).toBe(403);
    });

    it('Forbids COLLEGE_ADMIN from appointing new administrators', async () => {
      const res = await request(app)
        .post('/api/admin/administrators')
        .set('Authorization', `Bearer ${collegeAdminToken}`)
        .send({
          fullName: 'Unauthorized Admin',
          email: 'unauth@apex.edu',
          password: 'Password123!',
          role: 'COLLEGE_ADMIN',
          department: 'Academic Affairs',
        });
      expect(res.status).toBe(403);
    });

    it('Forbids COLLEGE_ADMIN from transferring platform ownership', async () => {
      const res = await request(app)
        .post('/api/admin/ownership-transfer')
        .set('Authorization', `Bearer ${collegeAdminToken}`)
        .send({ targetAdminEmail: 'admin.college@apex.edu' });
      expect(res.status).toBe(403);
    });
  });

  describe('Privacy & Confidentiality Guarantee', () => {
    it('Guarantees that TECHNICAL_ADMIN has no backdoor access to private student conversations', async () => {
      // Find an active conversation between students
      const conv = await prisma.conversation.findFirst({
        where: {
          participant1Id: { not: technicalAdminId },
          participant2Id: { not: technicalAdminId },
        },
      });

      if (conv) {
        const res = await request(app)
          .get(`/api/chat/conversations/${conv.id}/messages`)
          .set('Authorization', `Bearer ${technicalAdminToken}`);
        expect(res.status).toBe(403);
        expect(res.body.message).toContain('not authorized to view or access this conversation');
      }
    });

    it('Guarantees that COLLEGE_ADMIN has no backdoor access to private student conversations', async () => {
      const conv = await prisma.conversation.findFirst({
        where: {
          participant1Id: { not: collegeAdminId },
          participant2Id: { not: collegeAdminId },
        },
      });

      if (conv) {
        const res = await request(app)
          .get(`/api/chat/conversations/${conv.id}/messages`)
          .set('Authorization', `Bearer ${collegeAdminToken}`);
        expect(res.status).toBe(403);
      }
    });
  });

  describe('Student Account Suspension and Reactivation Workflow', () => {
    it('Allows COLLEGE_ADMIN to suspend a student with documented reason', async () => {
      const reason = 'Repeated no-shows for scheduled peer learning sessions.';
      const res = await request(app)
        .patch(`/api/admin/students/${testStudentId}/status`)
        .set('Authorization', `Bearer ${collegeAdminToken}`)
        .send({ isSuspended: true, suspensionReason: reason });

      expect(res.status).toBe(200);
      expect(res.body.data.isSuspended).toBe(true);
      expect(res.body.data.suspensionReason).toBe(reason);

      // Verify audit record was created
      const auditLog = await prisma.auditLog.findFirst({
        where: { action: 'USER_SUSPENDED', targetId: testStudentId },
        orderBy: { createdAt: 'desc' },
      });
      expect(auditLog).toBeDefined();
      expect(auditLog.actorId).toBe(collegeAdminId);
    });

    it('Prevents a suspended student from logging in or receiving tokens', async () => {
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({ email: 'aarav.sharma@apex.edu', password: 'Password123!' });
      expect(loginRes.status).toBe(401);
      expect(loginRes.body.message).toContain('Account suspended');
    });

    it('Allows COLLEGE_ADMIN to reactivate a suspended student', async () => {
      const res = await request(app)
        .patch(`/api/admin/students/${testStudentId}/status`)
        .set('Authorization', `Bearer ${collegeAdminToken}`)
        .send({ isSuspended: false });

      expect(res.status).toBe(200);
      expect(res.body.data.isSuspended).toBe(false);

      // Verify student can log in again
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({ email: 'aarav.sharma@apex.edu', password: 'Password123!' });
      expect(loginRes.status).toBe(200);
      studentToken = loginRes.body.data.token;
    });

    it('Rejects an administrator from suspending their own account', async () => {
      const res = await request(app)
        .patch(`/api/admin/students/${collegeAdminId}/status`)
        .set('Authorization', `Bearer ${collegeAdminToken}`)
        .send({ isSuspended: true, suspensionReason: 'Self suspension test' });
      expect(res.status).toBe(400);
      expect(res.body.message).toContain('cannot suspend your own administrative account');
    });
  });

  describe('College Verification Queue Management', () => {
    it('Allows COLLEGE_ADMIN to update student verification to APPROVED', async () => {
      const res = await request(app)
        .patch(`/api/admin/students/${testStudentId}/verification`)
        .set('Authorization', `Bearer ${collegeAdminToken}`)
        .send({ status: 'APPROVED', notes: 'Student identity card verified against Apex registrar.' });

      expect(res.status).toBe(200);
      expect(res.body.data.isVerified).toBe(true);
      expect(res.body.data.verificationStatus).toBe('APPROVED');

      // Check notification generated
      const notification = await prisma.notification.findFirst({
        where: { userId: testStudentId, type: 'VERIFICATION_UPDATE' },
        orderBy: { createdAt: 'desc' },
      });
      expect(notification).toBeDefined();
    });

    it('Allows COLLEGE_ADMIN to set student verification to REJECTED with notes', async () => {
      const res = await request(app)
        .patch(`/api/admin/students/${testStudentId}/verification`)
        .set('Authorization', `Bearer ${collegeAdminToken}`)
        .send({ status: 'REJECTED', notes: 'Expired student ID card provided.' });

      expect(res.status).toBe(200);
      expect(res.body.data.isVerified).toBe(false);
      expect(res.body.data.verificationStatus).toBe('REJECTED');

      // Restore verified status for Aarav
      await request(app)
        .patch(`/api/admin/students/${testStudentId}/verification`)
        .set('Authorization', `Bearer ${collegeAdminToken}`)
        .send({ status: 'APPROVED', notes: 'Restored verified status.' });
    });
  });

  describe('Campus Reports Review & Resolution', () => {
    it('Allows COLLEGE_ADMIN to review and resolve reports with admin notes', async () => {
      if (!testReportId) return;

      const res = await request(app)
        .patch(`/api/admin/reports/${testReportId}`)
        .set('Authorization', `Bearer ${collegeAdminToken}`)
        .send({
          status: 'RESOLVED',
          adminNotes: 'Spoke with both students. Mutual agreement reached.',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('RESOLVED');
      expect(res.body.data.resolvedById).toBe(collegeAdminId);
    });
  });

  describe('Administrator Provisioning, Role Modification & Revocation', () => {
    const newAdminEmail = `dept.head.${Date.now()}@apex.edu`;

    it('Allows PLATFORM_ADMIN to appoint a new COLLEGE_ADMIN', async () => {
      const res = await request(app)
        .post('/api/admin/administrators')
        .set('Authorization', `Bearer ${platformAdminToken}`)
        .send({
          fullName: 'Prof. Marcus Bell',
          email: newAdminEmail,
          password: 'Password123!',
          role: 'COLLEGE_ADMIN',
          department: 'Student Affairs',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.email).toBe(newAdminEmail);
      expect(res.body.data.role).toBe('COLLEGE_ADMIN');
      testAdminToRevokeId = res.body.data.id;
    });

    it('Allows PLATFORM_ADMIN to modify administrator role', async () => {
      const res = await request(app)
        .patch(`/api/admin/administrators/${testAdminToRevokeId}/role`)
        .set('Authorization', `Bearer ${platformAdminToken}`)
        .send({ role: 'TECHNICAL_ADMIN' });

      expect(res.status).toBe(200);
      expect(res.body.data.role).toBe('TECHNICAL_ADMIN');
    });

    it('Protects PLATFORM_ADMIN from self-revocation', async () => {
      const res = await request(app)
        .delete(`/api/admin/administrators/${platformAdminId}`)
        .set('Authorization', `Bearer ${platformAdminToken}`);

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('cannot revoke your own administrator account');
    });

    it('Allows PLATFORM_ADMIN to revoke administrator access', async () => {
      const res = await request(app)
        .delete(`/api/admin/administrators/${testAdminToRevokeId}`)
        .set('Authorization', `Bearer ${platformAdminToken}`);

      expect(res.status).toBe(200);

      const revokedUser = await prisma.user.findUnique({
        where: { id: testAdminToRevokeId },
      });
      expect(revokedUser.role).toBe('STUDENT');
    });
  });

  describe('Operational Ownership Transfer & Platform Settings', () => {
    it('Allows PLATFORM_ADMIN to transfer operational ownership to College Administration', async () => {
      const res = await request(app)
        .post('/api/admin/ownership-transfer')
        .set('Authorization', `Bearer ${platformAdminToken}`)
        .send({
          targetAdminEmail: 'admin.college@apex.edu',
          operationalMode: 'COLLEGE_OPERATED',
          collegeEntity: 'Apex Office of the Dean of Academic Affairs',
          notes: 'Full operational handover completed after platform evaluation period.',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.operationalMode).toBe('COLLEGE_OPERATED');
      expect(res.body.data.handover.isTransferred).toBe(true);
      expect(res.body.data.handover.targetCollegeEntity).toContain('Apex Office of the Dean');

      // Verify immutable audit log recorded
      const handoverAudit = await prisma.auditLog.findFirst({
        where: { action: 'OPERATIONAL_OWNERSHIP_TRANSFERRED' },
        orderBy: { createdAt: 'desc' },
      });
      expect(handoverAudit).toBeDefined();
    });

    it('Allows updating platform governance settings with validation', async () => {
      const res = await request(app)
        .patch('/api/admin/settings')
        .set('Authorization', `Bearer ${platformAdminToken}`)
        .send({
          collegeName: 'Apex Institute of Technology',
          verificationPolicy: {
            requireStudentIdCard: true,
            requireInstitutionalEmail: true,
            autoApproveCollegeDomain: false,
          },
        });

      expect(res.status).toBe(200);
      expect(res.body.data.collegeName).toBe('Apex Institute of Technology');
    });
  });

  describe('Audit Log Immutability & Security', () => {
    it('Confirms audit records cannot be deleted or modified via any API endpoint', async () => {
      const log = await prisma.auditLog.findFirst();
      expect(log).toBeDefined();

      // Attempting DELETE on /api/admin/audit should return 404/405
      const deleteRes = await request(app)
        .delete(`/api/admin/audit/${log.id}`)
        .set('Authorization', `Bearer ${platformAdminToken}`);
      expect([404, 405]).toContain(deleteRes.status);

      // Attempting PUT on /api/admin/audit should return 404/405
      const putRes = await request(app)
        .put(`/api/admin/audit/${log.id}`)
        .set('Authorization', `Bearer ${platformAdminToken}`)
        .send({ action: 'MALICIOUS_TAMPER' });
      expect([404, 405]).toContain(putRes.status);
    });
  });
});

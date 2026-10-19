import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

describe('Community Achievement Posts & Feed Tests', () => {
  let studentToken = '';
  let studentId = '';
  let student2Token = '';
  let student2Id = '';
  let adminToken = '';
  let testSkillId = '';
  let createdPostId = '';
  let createdCommentId = '';

  beforeAll(async () => {
    // 1. Login as Aarav Sharma (Verified Student)
    const login1 = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'aarav.sharma@apex.edu',
        password: 'Password123!',
      });
    expect(login1.status).toBe(200);
    studentToken = login1.body.data.token;
    studentId = login1.body.data.user.id;

    // 2. Login as Priya Patel (Student 2)
    const login2 = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'priya.patel@apex.edu',
        password: 'Password123!',
      });
    expect(login2.status).toBe(200);
    student2Token = login2.body.data.token;
    student2Id = login2.body.data.user.id;

    // 3. Login as Admin
    const loginAdmin = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'admin.platform@apex.edu',
        password: 'Password123!',
      });
    expect(loginAdmin.status).toBe(200);
    adminToken = loginAdmin.body.data.token;

    // Get an existing skill for tagging
    const skill = await prisma.skill.findFirst();
    if (skill) {
      testSkillId = skill.id;
    }
  });

  afterAll(async () => {
    // Clean up created post if still present
    if (createdPostId) {
      await prisma.post.deleteMany({
        where: { id: createdPostId },
      });
    }
  });

  it('POST /api/posts - Should create an achievement post', async () => {
    const postPayload = {
      title: 'Built an AI Autonomous Agent for Campus',
      description: 'Delighted to share that our team completed the HackApex Hackathon! Built with React, Vite, Node and Prisma.',
      category: 'HACKATHON',
      skillIds: testSkillId ? [testSkillId] : [],
      mediaUrls: ['/uploads/posts/demo-project.png'],
    };

    const res = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${studentToken}`)
      .send(postPayload);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.title).toBe(postPayload.title);
    expect(res.body.data.category).toBe('HACKATHON');
    expect(res.body.data.author.id).toBe(studentId);

    createdPostId = res.body.data.id;
  });

  it('GET /api/posts - Should list posts with category filter and pagination', async () => {
    const res = await request(app)
      .get('/api/posts?category=HACKATHON&sort=latest')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.posts)).toBe(true);
    expect(res.body.data.posts.length).toBeGreaterThan(0);
    const found = res.body.data.posts.find((p) => p.id === createdPostId);
    expect(found).toBeDefined();
    expect(found.isLiked).toBe(false);
  });

  it('GET /api/posts/:postId - Should get post details', async () => {
    const res = await request(app)
      .get(`/api/posts/${createdPostId}`)
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBe(createdPostId);
    expect(res.body.data.likesCount).toBe(0);
    expect(res.body.data.commentsCount).toBe(0);
  });

  it('POST /api/posts/:postId/like - Should toggle like (like -> unlike)', async () => {
    // 1. Like
    const likeRes = await request(app)
      .post(`/api/posts/${createdPostId}/like`)
      .set('Authorization', `Bearer ${student2Token}`);

    expect(likeRes.status).toBe(200);
    expect(likeRes.body.data.liked).toBe(true);
    expect(likeRes.body.data.likesCount).toBe(1);

    // 2. Unlike
    const unlikeRes = await request(app)
      .post(`/api/posts/${createdPostId}/like`)
      .set('Authorization', `Bearer ${student2Token}`);

    expect(unlikeRes.status).toBe(200);
    expect(unlikeRes.body.data.liked).toBe(false);
    expect(unlikeRes.body.data.likesCount).toBe(0);

    // 3. Re-like for comment test
    await request(app)
      .post(`/api/posts/${createdPostId}/like`)
      .set('Authorization', `Bearer ${student2Token}`);
  });

  it('POST /api/posts/:postId/comments - Should add a comment to post', async () => {
    const res = await request(app)
      .post(`/api/posts/${createdPostId}/comments`)
      .set('Authorization', `Bearer ${student2Token}`)
      .send({ content: 'Congratulations Aarav! Outstanding work.' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.content).toBe('Congratulations Aarav! Outstanding work.');
    expect(res.body.data.author.id).toBe(student2Id);

    createdCommentId = res.body.data.id;
  });

  it('DELETE /api/posts/:postId/comments/:commentId - Should delete own comment', async () => {
    const res = await request(app)
      .delete(`/api/posts/${createdPostId}/comments/${createdCommentId}`)
      .set('Authorization', `Bearer ${student2Token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('DELETE /api/posts/:postId - Security: Student 2 cannot delete Student 1 post', async () => {
    const res = await request(app)
      .delete(`/api/posts/${createdPostId}`)
      .set('Authorization', `Bearer ${student2Token}`);

    expect(res.status).toBe(403);
  });

  it('DELETE /api/posts/:postId - Author can delete own post', async () => {
    const res = await request(app)
      .delete(`/api/posts/${createdPostId}`)
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    // Verify it is gone
    const check = await request(app).get(`/api/posts/${createdPostId}`);
    expect(check.status).toBe(404);
    createdPostId = '';
  });
});

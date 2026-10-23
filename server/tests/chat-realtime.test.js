import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import http from 'http';
import { Server } from 'socket.io';
import { io as Client } from 'socket.io-client';
import app from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { setupSocket } from '../src/socket/chat.socket.js';

describe('Real-Time Private Messaging & Socket.IO Tests', () => {
  let httpServer;
  let ioServer;
  let serverPort;

  let aaravToken = '';
  let studentToken = '';
  let aaravId = '';
  let priyaToken = '';
  let priyaId = '';
  let rohitToken = '';
  let rohitId = '';
  let ananyaToken = '';
  let ananyaId = '';

  let acceptedConvId = '';
  let activeExchangeRequestId = '';

  beforeAll(async () => {
    // 1. Start HTTP + Socket.IO server on dynamic port
    httpServer = http.createServer(app);
    ioServer = new Server(httpServer, {
      cors: { origin: '*' },
    });
    setupSocket(ioServer);
    app.set('io', ioServer);

    await new Promise((resolve) => {
      httpServer.listen(0, () => {
        serverPort = httpServer.address().port;
        resolve();
      });
    });

    // 2. Log in users
    const [aaravRes, priyaRes, rohitRes, ananyaRes] = await Promise.all([
      request(app).post('/api/auth/login').send({ email: 'aarav.sharma@apex.edu', password: 'Password123!' }),
      request(app).post('/api/auth/login').send({ email: 'priya.patel@apex.edu', password: 'Password123!' }),
      request(app).post('/api/auth/login').send({ email: 'rohit.verma@apex.edu', password: 'Password123!' }),
      request(app).post('/api/auth/login').send({ email: 'ananya.singh@apex.edu', password: 'Password123!' }),
    ]);

    aaravToken = aaravRes.body.data.token;
    studentToken = aaravToken;
    aaravId = aaravRes.body.data.user.id;

    priyaToken = priyaRes.body.data.token;
    priyaId = priyaRes.body.data.user.id;

    rohitToken = rohitRes.body.data.token;
    rohitId = rohitRes.body.data.user.id;

    ananyaToken = ananyaRes.body.data.token;
    ananyaId = ananyaRes.body.data.user.id;

    // 3. Find pre-seeded accepted conversation between Aarav and Priya
    let conv = await prisma.conversation.findFirst({
      where: {
        OR: [
          { participant1Id: aaravId, participant2Id: priyaId },
          { participant1Id: priyaId, participant2Id: aaravId },
        ],
        exchangeRequest: { status: 'ACCEPTED' },
      },
    });

    if (!conv) {
      const existingConv = await prisma.conversation.findFirst({
        where: {
          OR: [
            { participant1Id: aaravId, participant2Id: priyaId },
            { participant1Id: priyaId, participant2Id: aaravId },
          ],
        },
        include: { exchangeRequest: true },
      });

      if (existingConv && existingConv.exchangeRequestId) {
        await prisma.exchangeRequest.update({
          where: { id: existingConv.exchangeRequestId },
          data: { status: 'ACCEPTED' },
        });
        conv = existingConv;
      }
    }

    expect(conv).toBeDefined();
    acceptedConvId = conv.id;
    activeExchangeRequestId = conv.exchangeRequestId;
  });

  afterAll(async () => {
    if (ioServer) ioServer.close();
    if (httpServer) {
      await new Promise((resolve) => httpServer.close(resolve));
    }
  });

  // Helper to create authenticated client socket
  function createAuthenticatedSocket(token) {
    return Client(`http://localhost:${serverPort}`, {
      auth: { token },
      transports: ['websocket'],
      forceNew: true,
      autoConnect: true,
    });
  }

  // ============================================================================
  // 1. Socket Authentication & Rejection of Unauthorized Connections
  // ============================================================================
  describe('Socket.IO Authentication Middleware', () => {
    it('Rejects socket connection without token', async () => {
      const socket = Client(`http://localhost:${serverPort}`, {
        transports: ['websocket'],
        forceNew: true,
      });

      const err = await new Promise((resolve) => {
        socket.on('connect_error', (e) => resolve(e));
      });

      expect(err.message).toContain('Authentication token required');
      socket.close();
    });

    it('Rejects socket connection with invalid token', async () => {
      const socket = Client(`http://localhost:${serverPort}`, {
        auth: { token: 'invalid_malformed_jwt_token' },
        transports: ['websocket'],
        forceNew: true,
      });

      const err = await new Promise((resolve) => {
        socket.on('connect_error', (e) => resolve(e));
      });

      expect(err.message).toContain('Authentication failed');
      socket.close();
    });

    it('Rejects socket connection for suspended student account', async () => {
      // Temporarily create suspended user & token
      const suspendedUser = await prisma.user.create({
        data: {
          fullName: 'Suspended Socket User',
          email: 'suspended.socket@apex.edu',
          passwordHash: 'dummy',
          role: 'STUDENT',
          isSuspended: true,
        },
      });

      const jwt = (await import('jsonwebtoken')).default;
      const suspendedToken = jwt.sign(
        { id: suspendedUser.id, email: suspendedUser.email, role: 'STUDENT' },
        process.env.JWT_SECRET || 'skillswap_default_secret'
      );

      const socket = Client(`http://localhost:${serverPort}`, {
        auth: { token: suspendedToken },
        transports: ['websocket'],
        forceNew: true,
      });

      const err = await new Promise((resolve) => {
        socket.on('connect_error', (e) => resolve(e));
      });

      expect(err.message).toContain('Account is suspended');
      socket.close();

      await prisma.user.delete({ where: { id: suspendedUser.id } });
    });

    it('Successfully authenticates valid student connection', async () => {
      const socket = createAuthenticatedSocket(aaravToken);
      await new Promise((resolve) => socket.on('connect', resolve));
      expect(socket.connected).toBe(true);
      socket.close();
    });
  });

  // ============================================================================
  // 2. Chat Inaccessible Before Acceptance & When Declined
  // ============================================================================
  describe('Exchange Request Lifecycle Chat Locking', () => {
    let pendingRequestId = '';
    let pendingSkillId = '';

    beforeAll(async () => {
      const pythonSkill = await prisma.skill.findFirst({ where: { name: { contains: 'Python' } } });
      pendingSkillId = pythonSkill.id;

      // Aarav sends request to Ananya (starts in PENDING)
      const res = await request(app)
        .post('/api/requests')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          receiverId: ananyaId,
          skillWantedId: pendingSkillId,
          message: 'Can you teach me Python data analysis?',
        });
      expect(res.status).toBe(201);
      pendingRequestId = res.body.data.id;
    });

    it('Chat remains unavailable while request is PENDING', async () => {
      // 1. REST check: no conversation exists yet or conversation is inaccessible
      const convRes = await request(app)
        .get('/api/chat/conversations')
        .set('Authorization', `Bearer ${studentToken}`);
      expect(convRes.status).toBe(200);

      // Pending exchange must NOT appear in active chat conversations
      const pendingChat = convRes.body.data.find((c) => c.exchangeRequestId === pendingRequestId);
      expect(pendingChat).toBeUndefined();

      // 2. Socket check: if a conversation is artificially created while PENDING, room join must be rejected
      const tempConv = await prisma.conversation.create({
        data: {
          exchangeRequestId: pendingRequestId,
          participant1Id: aaravId,
          participant2Id: ananyaId,
        },
      });

      const socketA = createAuthenticatedSocket(aaravToken);
      await new Promise((resolve) => socketA.on('connect', resolve));

      const joinRes = await new Promise((resolve) => {
        socketA.emit('join_conversation', { conversationId: tempConv.id }, resolve);
      });

      expect(joinRes.success).toBe(false);
      expect(joinRes.error).toContain('Chat unavailable: exchange is in \'PENDING\' status');

      // Send message via socket must also be rejected
      const sendRes = await new Promise((resolve) => {
        socketA.emit('send_message', { conversationId: tempConv.id, content: 'Test message before accept' }, resolve);
      });
      expect(sendRes.success).toBe(false);
      expect(sendRes.error).toContain('Chat is locked');

      socketA.close();
      await prisma.conversation.delete({ where: { id: tempConv.id } });
    });

    it('If declined, chat remains unavailable', async () => {
      // Ananya declines request
      const declineRes = await request(app)
        .patch(`/api/requests/${pendingRequestId}/decline`)
        .set('Authorization', `Bearer ${ananyaToken}`)
        .send({ reason: 'Schedule conflict this semester' });
      expect(declineRes.status).toBe(200);
      expect(declineRes.body.data.status).toBe('DECLINED');

      // Conversations list still does not include declined request
      const convRes = await request(app)
        .get('/api/chat/conversations')
        .set('Authorization', `Bearer ${studentToken}`);
      expect(convRes.status).toBe(200);
      const declinedChat = convRes.body.data.find((c) => c.exchangeRequestId === pendingRequestId);
      expect(declinedChat).toBeUndefined();
    });

    it('If accepted, backend makes conversation available to both participants', async () => {
      const cat = await prisma.skillCategory.findFirst();
      const uniqueSkill = await prisma.skill.create({
        data: {
          name: `Acceptance Chat Test ${Date.now()}`,
          categoryId: cat.id,
          description: 'Unique skill for chat acceptance test',
        },
      });

      const reqRes = await request(app)
        .post('/api/requests')
        .set('Authorization', `Bearer ${ananyaToken}`)
        .send({
          receiverId: aaravId,
          skillWantedId: uniqueSkill.id,
          message: 'Would love to learn this from you!',
        });
      expect(reqRes.status).toBe(201);
      const newReqId = reqRes.body.data.id;

      // Aarav accepts request
      const acceptRes = await request(app)
        .patch(`/api/requests/${newReqId}/accept`)
        .set('Authorization', `Bearer ${studentToken}`);
      expect(acceptRes.status).toBe(200);
      expect(acceptRes.body.data.request.status).toBe('ACCEPTED');
      const newConvId = acceptRes.body.data.conversation.id;

      // Both Aarav and Ananya now see this conversation in their conversation list
      const [aaravConvs, ananyaConvs] = await Promise.all([
        request(app).get('/api/chat/conversations').set('Authorization', `Bearer ${studentToken}`),
        request(app).get('/api/chat/conversations').set('Authorization', `Bearer ${ananyaToken}`),
      ]);

      expect(aaravConvs.body.data.some((c) => c.id === newConvId)).toBe(true);
      expect(ananyaConvs.body.data.some((c) => c.id === newConvId)).toBe(true);
    });
  });

  // ============================================================================
  // 3. Authorization & Room Privacy: Non-Participants Strictly Blocked
  // ============================================================================
  describe('Room Isolation & Non-Participant Rejection', () => {
    it('Blocks third-party student (Rohit) from joining Aarav & Priya\'s room', async () => {
      const rohitSocket = createAuthenticatedSocket(rohitToken);
      await new Promise((resolve) => rohitSocket.on('connect', resolve));

      const joinRes = await new Promise((resolve) => {
        rohitSocket.emit('join_conversation', { conversationId: acceptedConvId }, resolve);
      });

      expect(joinRes.success).toBe(false);
      expect(joinRes.error).toContain('Unauthorized');

      rohitSocket.close();
    });

    it('Blocks third-party student (Rohit) from sending messages via Socket', async () => {
      const rohitSocket = createAuthenticatedSocket(rohitToken);
      await new Promise((resolve) => rohitSocket.on('connect', resolve));

      const sendRes = await new Promise((resolve) => {
        rohitSocket.emit(
          'send_message',
          { conversationId: acceptedConvId, content: 'Infiltrator message' },
          resolve
        );
      });

      expect(sendRes.success).toBe(false);
      expect(sendRes.error).toContain('Unauthorized');

      rohitSocket.close();
    });

    it('Blocks third-party student (Rohit) from reading or sending via REST', async () => {
      const getRes = await request(app)
        .get(`/api/chat/conversations/${acceptedConvId}/messages`)
        .set('Authorization', `Bearer ${rohitToken}`);
      expect(getRes.status).toBe(403);

      const postRes = await request(app)
        .post(`/api/chat/conversations/${acceptedConvId}/messages`)
        .set('Authorization', `Bearer ${rohitToken}`)
        .send({ content: 'Unauthorized REST attempt' });
      expect(postRes.status).toBe(403);
    });
  });

  // ============================================================================
  // 4. Real-Time Two-Way Messaging Without Refresh & Persistence
  // ============================================================================
  describe('Real-Time Message Broadcast, Persistence & Unread Read Receipts', () => {
    let socketAarav;
    let socketPriya;

    beforeAll(async () => {
      socketAarav = createAuthenticatedSocket(aaravToken);
      socketPriya = createAuthenticatedSocket(priyaToken);

      await Promise.all([
        new Promise((resolve) => socketAarav.on('connect', resolve)),
        new Promise((resolve) => socketPriya.on('connect', resolve)),
      ]);

      // Both join conversation room
      const [joinA, joinP] = await Promise.all([
        new Promise((resolve) => socketAarav.emit('join_conversation', { conversationId: acceptedConvId }, resolve)),
        new Promise((resolve) => socketPriya.emit('join_conversation', { conversationId: acceptedConvId }, resolve)),
      ]);

      expect(joinA.success).toBe(true);
      expect(joinP.success).toBe(true);
    });

    afterAll(() => {
      if (socketAarav) socketAarav.close();
      if (socketPriya) socketPriya.close();
    });

    it('Both participants receive new messages in real-time without refreshing page', async () => {
      const uniqueMsgText = `Live message exchange test ${Date.now()}`;

      // Priya listens for live broadcast
      const priyaReceivedPromise = new Promise((resolve) => {
        socketPriya.once('new_message', (msg) => {
          resolve(msg);
        });
      });

      // Aarav sends message
      const sendRes = await new Promise((resolve) => {
        socketAarav.emit(
          'send_message',
          { conversationId: acceptedConvId, content: uniqueMsgText },
          resolve
        );
      });
      expect(sendRes.success).toBe(true);
      expect(sendRes.message.content).toBe(uniqueMsgText);
      expect(sendRes.message.senderId).toBe(aaravId);

      // Priya receives live event instantly
      const liveMsg = await priyaReceivedPromise;
      expect(liveMsg.content).toBe(uniqueMsgText);
      expect(liveMsg.conversationId).toBe(acceptedConvId);
      expect(liveMsg.senderId).toBe(aaravId);
    });

    it('Messages persist in PostgreSQL after reconnection', async () => {
      // Fetch messages via REST endpoint to verify DB persistence
      const res = await request(app)
        .get(`/api/chat/conversations/${acceptedConvId}/messages`)
        .set('Authorization', `Bearer ${priyaToken}`);
      expect(res.status).toBe(200);

      const items = res.body.data.messages;
      expect(items.length).toBeGreaterThan(0);
      const last = items[items.length - 1];
      expect(last.senderId).toBe(aaravId);
    });

    it('Marking messages read updates status and broadcasts read receipt', async () => {
      // Priya marks messages in conversation as read
      const readBroadcastPromise = new Promise((resolve) => {
        socketAarav.once('messages_read', (data) => resolve(data));
      });

      const markRes = await new Promise((resolve) => {
        socketPriya.emit('mark_read', { conversationId: acceptedConvId }, resolve);
      });
      expect(markRes.success).toBe(true);

      const readReceipt = await readBroadcastPromise;
      expect(readReceipt.conversationId).toBe(acceptedConvId);
      expect(readReceipt.readBy).toBe(priyaId);
    });

    it('Enforces spam protection & rate limiting on rapid socket bursts', async () => {
      // Rapidly fire 6 messages
      const results = await Promise.all([
        new Promise((r) => socketAarav.emit('send_message', { conversationId: acceptedConvId, content: 'Spam 1' }, r)),
        new Promise((r) => socketAarav.emit('send_message', { conversationId: acceptedConvId, content: 'Spam 2' }, r)),
        new Promise((r) => socketAarav.emit('send_message', { conversationId: acceptedConvId, content: 'Spam 3' }, r)),
        new Promise((r) => socketAarav.emit('send_message', { conversationId: acceptedConvId, content: 'Spam 4' }, r)),
        new Promise((r) => socketAarav.emit('send_message', { conversationId: acceptedConvId, content: 'Spam 5' }, r)),
        new Promise((r) => socketAarav.emit('send_message', { conversationId: acceptedConvId, content: 'Spam 6' }, r)),
      ]);

      const rateLimitHit = results.some((r) => r.success === false && r.error.includes('Rate limit'));
      expect(rateLimitHit).toBe(true);
    });
  });

  // ============================================================================
  // 5. Blocking Controls on Messaging
  // ============================================================================
  describe('Blocking Controls and Retention', () => {
    it('Blocks socket and REST messages when a block is placed between participants', async () => {
      // Aarav blocks Priya
      const blockRes = await request(app)
        .post(`/api/profile/block/${priyaId}`)
        .set('Authorization', `Bearer ${studentToken}`);
      expect(blockRes.status).toBe(200);

      // REST send must fail
      const restSend = await request(app)
        .post(`/api/chat/conversations/${acceptedConvId}/messages`)
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ content: 'Attempting to message blocked peer' });
      expect(restSend.status).toBe(403);

      // Socket send must fail
      const socketA = createAuthenticatedSocket(aaravToken);
      await new Promise((r) => socketA.on('connect', r));

      const socketSend = await new Promise((resolve) => {
        socketA.emit(
          'send_message',
          { conversationId: acceptedConvId, content: 'Socket message to blocked user' },
          resolve
        );
      });
      expect(socketSend.success).toBe(false);
      expect(socketSend.error).toContain('blocked');

      socketA.close();

      // Clean up: Unblock Priya
      await request(app)
        .delete(`/api/profile/block/${priyaId}`)
        .set('Authorization', `Bearer ${studentToken}`);
    });
  });

  // ============================================================================
  // 6. Session Coordination (Time, Location & Meeting URL)
  // ============================================================================
  describe('Peer Learning Session Coordination', () => {
    it('Participants can propose, review, and confirm session meeting details', async () => {
      const scheduledDate = new Date(Date.now() + 86400000 * 3).toISOString();

      // Aarav proposes an in-person meeting
      const proposeRes = await request(app)
        .post('/api/sessions')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          exchangeRequestId: activeExchangeRequestId,
          scheduledAt: scheduledDate,
          locationType: 'IN_PERSON',
          locationDetails: 'Campus Main Library, 2nd Floor Room 3B',
          notes: 'Focus on Flutter widgets first hour, React hooks second hour',
        });
      expect(proposeRes.status).toBe(200);
      expect(proposeRes.body.data.locationDetails).toBe('Campus Main Library, 2nd Floor Room 3B');
      const sessionId = proposeRes.body.data.id;

      // Priya confirms agreement
      const confirmRes = await request(app)
        .patch(`/api/sessions/${sessionId}/status`)
        .set('Authorization', `Bearer ${priyaToken}`)
        .send({ status: 'CONFIRMED' });
      expect(confirmRes.status).toBe(200);
      expect(confirmRes.body.data.status).toBe('CONFIRMED');

      // Retrieve session by exchange request
      const getSess = await request(app)
        .get(`/api/sessions/exchange/${activeExchangeRequestId}`)
        .set('Authorization', `Bearer ${studentToken}`);
      expect(getSess.status).toBe(200);
      expect(getSess.body.data.status).toBe('CONFIRMED');
    });
  });

  // ============================================================================
  // 7. REST API Real-Time Broadcast Integration
  // ============================================================================
  describe('REST API to Socket.IO Real-Time Synchronization', () => {
    it('REST message creation broadcasts new_message event to conversation room', async () => {
      const socketPriya = createAuthenticatedSocket(priyaToken);
      await new Promise((r) => socketPriya.on('connect', r));

      await new Promise((resolve) => {
        socketPriya.emit('join_conversation', { conversationId: acceptedConvId }, resolve);
      });

      const uniqueContent = `REST-to-socket sync test ${Date.now()}`;

      const priyaBroadcastPromise = new Promise((resolve) => {
        socketPriya.once('new_message', (msg) => resolve(msg));
      });

      // Aarav sends message via REST API
      const restRes = await request(app)
        .post(`/api/chat/conversations/${acceptedConvId}/messages`)
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ content: uniqueContent });

      expect(restRes.status).toBe(201);

      // Priya should receive live socket broadcast
      const broadcastMsg = await priyaBroadcastPromise;
      expect(broadcastMsg.content).toBe(uniqueContent);
      expect(broadcastMsg.conversationId).toBe(acceptedConvId);
      expect(broadcastMsg.senderId).toBe(aaravId);

      socketPriya.close();
    });
  });

  // ============================================================================
  // 8. WebRTC Audio & Video Calling Signaling Flow
  // ============================================================================
  describe('WebRTC Audio & Video Calling Signaling', () => {
    let socketAarav;
    let socketPriya;
    let socketRohit;

    beforeAll(async () => {
      socketAarav = createAuthenticatedSocket(aaravToken);
      socketPriya = createAuthenticatedSocket(priyaToken);
      socketRohit = createAuthenticatedSocket(rohitToken);

      await Promise.all([
        new Promise((r) => socketAarav.on('connect', r)),
        new Promise((r) => socketPriya.on('connect', r)),
        new Promise((r) => socketRohit.on('connect', r)),
      ]);
    });

    afterAll(() => {
      if (socketAarav) socketAarav.close();
      if (socketPriya) socketPriya.close();
      if (socketRohit) socketRohit.close();
    });

    it('Aarav initiates call -> Priya receives call:incoming event', async () => {
      const mockOffer = { type: 'offer', sdp: 'v=0\r\no=mockOffer 123456' };

      const incomingPromise = new Promise((resolve) => {
        socketPriya.once('call:incoming', (callData) => resolve(callData));
      });

      const initiateRes = await new Promise((resolve) => {
        socketAarav.emit(
          'call:initiate',
          {
            conversationId: acceptedConvId,
            toUserId: priyaId,
            isVideo: true,
            offer: mockOffer,
          },
          resolve
        );
      });

      expect(initiateRes.success).toBe(true);
      expect(initiateRes.callId).toBeDefined();

      const incomingData = await incomingPromise;
      expect(incomingData.callerId).toBe(aaravId);
      expect(incomingData.callerName).toContain('Aarav');
      expect(incomingData.isVideo).toBe(true);
      expect(incomingData.offer).toEqual(mockOffer);
      expect(incomingData.conversationId).toBe(acceptedConvId);
    });

    it('Priya answers call -> Aarav receives call:answered event', async () => {
      const mockAnswer = { type: 'answer', sdp: 'v=0\r\no=mockAnswer 654321' };

      const answeredPromise = new Promise((resolve) => {
        socketAarav.once('call:answered', (data) => resolve(data));
      });

      socketPriya.emit('call:answer', {
        conversationId: acceptedConvId,
        toUserId: aaravId,
        answer: mockAnswer,
      });

      const answerData = await answeredPromise;
      expect(answerData.fromUserId).toBe(priyaId);
      expect(answerData.answer).toEqual(mockAnswer);
    });

    it('ICE candidates are exchanged between participants', async () => {
      const mockCandidate = { candidate: 'candidate:1 1 UDP 2130706431 10.39.124.48 5000 typ host', sdpMid: '0', sdpMLineIndex: 0 };

      const icePromise = new Promise((resolve) => {
        socketAarav.once('call:ice_candidate', (data) => resolve(data));
      });

      socketPriya.emit('call:ice_candidate', {
        conversationId: acceptedConvId,
        toUserId: aaravId,
        candidate: mockCandidate,
      });

      const iceData = await icePromise;
      expect(iceData.fromUserId).toBe(priyaId);
      expect(iceData.candidate).toEqual(mockCandidate);
    });

    it('Ending call emits call:ended to peer', async () => {
      const endedPromise = new Promise((resolve) => {
        socketPriya.once('call:ended', (data) => resolve(data));
      });

      socketAarav.emit('call:end', {
        conversationId: acceptedConvId,
        toUserId: priyaId,
      });

      const endedData = await endedPromise;
      expect(endedData.fromUserId).toBe(aaravId);
    });

    it('Declining call emits call:declined with reason', async () => {
      const declinedPromise = new Promise((resolve) => {
        socketAarav.once('call:declined', (data) => resolve(data));
      });

      socketPriya.emit('call:decline', {
        conversationId: acceptedConvId,
        toUserId: aaravId,
        reason: 'In class right now',
      });

      const declinedData = await declinedPromise;
      expect(declinedData.fromUserId).toBe(priyaId);
      expect(declinedData.reason).toBe('In class right now');
    });

    it('Non-participant (Rohit) cannot initiate call in Aarav & Priya conversation', async () => {
      const callRes = await new Promise((resolve) => {
        socketRohit.emit(
          'call:initiate',
          {
            conversationId: acceptedConvId,
            toUserId: priyaId,
            isVideo: true,
          },
          resolve
        );
      });

      expect(callRes.success).toBe(false);
      expect(callRes.error).toContain('Unauthorized');
    });
  });
});

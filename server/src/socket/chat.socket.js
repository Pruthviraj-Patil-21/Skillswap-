import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma.js';

export function setupSocket(io) {
  // Socket.IO authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.split(' ')[1];
      if (!token) {
        return next(new Error('Authentication token required'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'skillswap_default_secret');
      const user = await prisma.user.findUnique({
        where: { id: decoded.id },
        select: { id: true, fullName: true, role: true, isSuspended: true, isVerified: true, verificationStatus: true },
      });

      if (!user) {
        return next(new Error('User account not found'));
      }

      if (user.isSuspended) {
        return next(new Error('Account is suspended. Access denied.'));
      }

      socket.user = user;
      socket.messageTimestamps = [];
      next();
    } catch (err) {
      next(new Error('Authentication failed: ' + err.message));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user.id;
    // Join personal user notification room
    socket.join(`user:${userId}`);

    /**
     * Join conversation room
     * Strictly verifies participant authorization & exchange status
     */
    socket.on('join_conversation', async ({ conversationId }, callback) => {
      try {
        if (!conversationId) {
          if (callback) callback({ success: false, error: 'Conversation ID required' });
          return;
        }

        const conversation = await prisma.conversation.findUnique({
          where: { id: conversationId },
          include: {
            exchangeRequest: true,
            participant1: { select: { id: true, isSuspended: true } },
            participant2: { select: { id: true, isSuspended: true } },
          },
        });

        if (!conversation) {
          if (callback) callback({ success: false, error: 'Conversation not found' });
          return;
        }

        // Verify participant strictly on the server
        const isParticipant = conversation.participant1Id === userId || conversation.participant2Id === userId;
        if (!isParticipant) {
          if (callback) callback({ success: false, error: 'Unauthorized: You are not a participant in this conversation' });
          return;
        }

        // Verify exchange status is ACCEPTED or COMPLETED (chat locked before acceptance)
        const reqStatus = conversation.exchangeRequest?.status;
        if (!['ACCEPTED', 'COMPLETED'].includes(reqStatus)) {
          if (callback) {
            callback({
              success: false,
              error: `Chat unavailable: exchange is in '${reqStatus}' status. Chat is unlocked only after acceptance.`,
            });
          }
          return;
        }

        // Verify neither participant is suspended
        if (conversation.participant1.isSuspended || conversation.participant2.isSuspended) {
          if (callback) callback({ success: false, error: 'Chat unavailable: a participant account is suspended.' });
          return;
        }

        const peerId = conversation.participant1Id === userId ? conversation.participant2Id : conversation.participant1Id;

        // Check if communication is blocked
        const isBlocked = await prisma.blockedUser.findFirst({
          where: {
            OR: [
              { blockerId: userId, blockedId: peerId },
              { blockerId: peerId, blockedId: userId },
            ],
          },
        });

        if (isBlocked) {
          if (callback) callback({ success: false, error: 'Chat unavailable: communication is blocked between participants.' });
          return;
        }

        socket.join(`conversation:${conversationId}`);
        if (callback) callback({ success: true, conversationId });
      } catch (err) {
        if (callback) callback({ success: false, error: err.message });
      }
    });

    /**
     * Leave conversation room
     */
    socket.on('leave_conversation', ({ conversationId }) => {
      if (conversationId) {
        socket.leave(`conversation:${conversationId}`);
      }
    });

    /**
     * Send message via socket with server-side participant verification,
     * request-acceptance checks, rate limiting, and persistence.
     */
    socket.on('send_message', async ({ conversationId, content }, callback) => {
      try {
        if (!conversationId || !content || !content.trim()) {
          if (callback) callback({ success: false, error: 'Invalid message content' });
          return;
        }

        const trimmedContent = content.trim();
        if (trimmedContent.length > 3000) {
          if (callback) callback({ success: false, error: 'Message cannot exceed 3000 characters' });
          return;
        }

        // Spam protection / Rate limiting (max 5 messages per 3 seconds per connection)
        const now = Date.now();
        socket.messageTimestamps = (socket.messageTimestamps || []).filter((ts) => now - ts < 3000);
        if (socket.messageTimestamps.length >= 5) {
          if (callback) callback({ success: false, error: 'Rate limit exceeded. Please wait a moment before sending more messages.' });
          return;
        }
        socket.messageTimestamps.push(now);

        const conversation = await prisma.conversation.findUnique({
          where: { id: conversationId },
          include: {
            exchangeRequest: true,
            participant1: { select: { id: true, isSuspended: true } },
            participant2: { select: { id: true, isSuspended: true } },
          },
        });

        if (!conversation) {
          if (callback) callback({ success: false, error: 'Conversation not found' });
          return;
        }

        // Server-side participant check (never trust client claims)
        const isParticipant = conversation.participant1Id === userId || conversation.participant2Id === userId;
        if (!isParticipant) {
          if (callback) callback({ success: false, error: 'Unauthorized: You are not a participant in this conversation' });
          return;
        }

        // Request acceptance check
        const reqStatus = conversation.exchangeRequest?.status;
        if (!['ACCEPTED', 'COMPLETED'].includes(reqStatus)) {
          if (callback) callback({ success: false, error: `Chat is locked: exchange is currently '${reqStatus}'` });
          return;
        }

        // Check account suspension
        if (conversation.participant1.isSuspended || conversation.participant2.isSuspended) {
          if (callback) callback({ success: false, error: 'Cannot send messages: account suspension is active.' });
          return;
        }

        // Check college verification
        if (socket.user.role === 'STUDENT' && (!socket.user.isVerified || socket.user.verificationStatus !== 'APPROVED')) {
          if (callback) callback({ success: false, error: 'Cannot send messages: student account is pending college verification.' });
          return;
        }

        const peerId = conversation.participant1Id === userId ? conversation.participant2Id : conversation.participant1Id;

        // Check blocking controls
        const isBlocked = await prisma.blockedUser.findFirst({
          where: {
            OR: [
              { blockerId: userId, blockedId: peerId },
              { blockerId: peerId, blockedId: userId },
            ],
          },
        });

        if (isBlocked) {
          if (callback) callback({ success: false, error: 'Cannot send messages: user communication is blocked.' });
          return;
        }

        // Persist message to PostgreSQL
        const message = await prisma.message.create({
          data: {
            conversationId,
            senderId: userId, // strictly derived from authenticated session
            content: trimmedContent,
          },
          include: {
            sender: { select: { id: true, fullName: true } },
          },
        });

        // Touch conversation timestamp
        await prisma.conversation.update({
          where: { id: conversationId },
          data: { updatedAt: new Date() },
        });

        // Broadcast real-time message to private conversation room
        io.to(`conversation:${conversationId}`).emit('new_message', message);

        // Notify peer's personal user room
        io.to(`user:${peerId}`).emit('notification', {
          title: `New message from ${socket.user.fullName}`,
          message: trimmedContent.length > 50 ? `${trimmedContent.slice(0, 50)}...` : trimmedContent,
          conversationId,
        });

        // Store notification record
        prisma.notification
          .create({
            data: {
              userId: peerId,
              title: `New message from ${socket.user.fullName}`,
              message: trimmedContent.length > 50 ? `${trimmedContent.slice(0, 50)}...` : trimmedContent,
              type: 'NEW_MESSAGE',
              link: `/student/messages?conv=${conversationId}`,
            },
          })
          .catch(() => {});

        if (callback) callback({ success: true, message });
      } catch (err) {
        if (callback) callback({ success: false, error: err.message });
      }
    });

    /**
     * Typing indicators with participant verification
     */
    socket.on('typing', async ({ conversationId }) => {
      if (!conversationId) return;
      const conv = await prisma.conversation.findUnique({
        where: { id: conversationId },
        select: { participant1Id: true, participant2Id: true },
      });
      if (conv && (conv.participant1Id === userId || conv.participant2Id === userId)) {
        socket.to(`conversation:${conversationId}`).emit('user_typing', {
          userId,
          userName: socket.user.fullName,
          conversationId,
        });
      }
    });

    socket.on('stop_typing', ({ conversationId }) => {
      if (conversationId) {
        socket.to(`conversation:${conversationId}`).emit('user_stop_typing', {
          userId,
          conversationId,
        });
      }
    });

    /**
     * Mark messages read
     */
    socket.on('mark_read', async ({ conversationId }, callback) => {
      try {
        if (!conversationId) return;
        const conv = await prisma.conversation.findUnique({
          where: { id: conversationId },
        });
        if (!conv || (conv.participant1Id !== userId && conv.participant2Id !== userId)) return;

        const peerId = conv.participant1Id === userId ? conv.participant2Id : conv.participant1Id;
        await prisma.message.updateMany({
          where: {
            conversationId,
            senderId: peerId,
            isRead: false,
          },
          data: {
            isRead: true,
            readAt: new Date(),
          },
        });

        socket.to(`conversation:${conversationId}`).emit('messages_read', {
          conversationId,
          readBy: userId,
        });

        if (callback) callback({ success: true });
      } catch (err) {
        if (callback) callback({ success: false, error: err.message });
      }
    });

    /**
     * WebRTC Audio & Video Calling Signaling
     * Real-time peer connection signaling with strict participant authorization
     */
    socket.on('call:initiate', async ({ conversationId, toUserId, isVideo, offer }, callback) => {
      try {
        if (!conversationId || !toUserId) {
          if (callback) callback({ success: false, error: 'Conversation and recipient ID required' });
          return;
        }

        const conv = await prisma.conversation.findUnique({
          where: { id: conversationId },
          include: {
            exchangeRequest: true,
            participant1: { select: { id: true, isSuspended: true, profile: { select: { avatarUrl: true } } } },
            participant2: { select: { id: true, isSuspended: true, profile: { select: { avatarUrl: true } } } },
          },
        });

        if (!conv) {
          if (callback) callback({ success: false, error: 'Conversation not found' });
          return;
        }

        // Verify participant strictly
        const isParticipant = (conv.participant1Id === userId && conv.participant2Id === toUserId) ||
                              (conv.participant2Id === userId && conv.participant1Id === toUserId);
        if (!isParticipant) {
          if (callback) callback({ success: false, error: 'Unauthorized: Not participants in this conversation' });
          return;
        }

        // Verify exchange status is accepted or completed
        const reqStatus = conv.exchangeRequest?.status;
        if (!['ACCEPTED', 'COMPLETED'].includes(reqStatus)) {
          if (callback) callback({ success: false, error: 'Calling is only available for accepted or completed exchanges.' });
          return;
        }

        // Verify account suspension
        if (conv.participant1.isSuspended || conv.participant2.isSuspended) {
          if (callback) callback({ success: false, error: 'Call unavailable: a participant account is suspended.' });
          return;
        }

        // Verify college verification
        if (socket.user.role === 'STUDENT' && (!socket.user.isVerified || socket.user.verificationStatus !== 'APPROVED')) {
          if (callback) callback({ success: false, error: 'Calling unavailable: student account is pending college verification.' });
          return;
        }

        // Check if communication is blocked
        const isBlocked = await prisma.blockedUser.findFirst({
          where: {
            OR: [
              { blockerId: userId, blockedId: toUserId },
              { blockerId: toUserId, blockedId: userId },
            ],
          },
        });

        if (isBlocked) {
          if (callback) callback({ success: false, error: 'Communication is blocked between participants.' });
          return;
        }

        const callerProfile = conv.participant1Id === userId ? conv.participant1.profile : conv.participant2.profile;
        const callId = `call_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

        // Notify recipient in their personal user room
        io.to(`user:${toUserId}`).emit('call:incoming', {
          callId,
          conversationId,
          callerId: userId,
          callerName: socket.user.fullName,
          callerAvatar: callerProfile?.avatarUrl || null,
          isVideo: Boolean(isVideo),
          offer: offer || null,
        });

        if (callback) callback({ success: true, callId });
      } catch (err) {
        if (callback) callback({ success: false, error: err.message });
      }
    });

    socket.on('call:answer', ({ conversationId, toUserId, answer }) => {
      if (toUserId) {
        io.to(`user:${toUserId}`).emit('call:answered', {
          conversationId,
          fromUserId: userId,
          answer,
        });
      }
    });

    socket.on('call:ice_candidate', ({ conversationId, toUserId, candidate }) => {
      if (toUserId && candidate) {
        io.to(`user:${toUserId}`).emit('call:ice_candidate', {
          conversationId,
          fromUserId: userId,
          candidate,
        });
      }
    });

    socket.on('call:decline', ({ conversationId, toUserId, reason }) => {
      if (toUserId) {
        io.to(`user:${toUserId}`).emit('call:declined', {
          conversationId,
          fromUserId: userId,
          reason: reason || 'Call declined',
        });
      }
    });

    socket.on('call:end', ({ conversationId, toUserId }) => {
      if (toUserId) {
        io.to(`user:${toUserId}`).emit('call:ended', {
          conversationId,
          fromUserId: userId,
        });
      }
    });

    socket.on('disconnect', () => {
      // Automatic cleanup by Socket.IO
    });
  });
}

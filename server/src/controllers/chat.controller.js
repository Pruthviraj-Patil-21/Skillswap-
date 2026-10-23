import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { NotFoundError, ForbiddenError, BadRequestError } from '../utils/errors.js';
import { successResponse } from '../utils/response.js';

export const sendMessageSchema = {
  body: z.object({
    content: z.string().min(1, 'Message cannot be empty').max(3000, 'Message cannot exceed 3000 characters'),
  }),
};

/**
 * Validate that user is an authorized participant and exchange is eligible for chat.
 * Strictly derives authorization from authenticated session.
 */
async function getAuthorizedConversation(conversationId, userId, { forSending = false } = {}) {
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: {
      exchangeRequest: {
        include: { skillWanted: true, skillOffered: true },
      },
      participant1: { select: { id: true, fullName: true, isSuspended: true, profile: true } },
      participant2: { select: { id: true, fullName: true, isSuspended: true, profile: true } },
    },
  });

  if (!conversation) {
    throw new NotFoundError('Conversation not found.');
  }

  // Security: strictly verify user membership (never trust client claim)
  const isParticipant = conversation.participant1Id === userId || conversation.participant2Id === userId;
  if (!isParticipant) {
    throw new ForbiddenError('You are not authorized to view or access this conversation.');
  }

  // Security: exchange must be ACCEPTED or COMPLETED. Chat is strictly locked before acceptance.
  const reqStatus = conversation.exchangeRequest.status;
  if (!['ACCEPTED', 'COMPLETED'].includes(reqStatus)) {
    throw new ForbiddenError(`Chat is inaccessible because the exchange is in '${reqStatus}' status.`);
  }

  // Check account suspension
  const currentParticipant = conversation.participant1Id === userId ? conversation.participant1 : conversation.participant2;
  const peer = conversation.participant1Id === userId ? conversation.participant2 : conversation.participant1;

  if (currentParticipant.isSuspended) {
    throw new ForbiddenError('Your account is currently suspended.');
  }

  if (peer.isSuspended) {
    throw new ForbiddenError('Communication unavailable: the other participant account is suspended.');
  }

  // For sending messages, enforce blocking controls
  if (forSending) {
    const isBlocked = await prisma.blockedUser.findFirst({
      where: {
        OR: [
          { blockerId: userId, blockedId: peer.id },
          { blockerId: peer.id, blockedId: userId },
        ],
      },
    });

    if (isBlocked) {
      throw new ForbiddenError('Communication is unavailable because of user blocking preferences.');
    }
  }

  return conversation;
}

export const getConversations = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Fetch conversations where user is participant AND exchange is ACCEPTED or COMPLETED
    const conversations = await prisma.conversation.findMany({
      where: {
        OR: [{ participant1Id: userId }, { participant2Id: userId }],
        exchangeRequest: {
          status: { in: ['ACCEPTED', 'COMPLETED'] },
        },
      },
      include: {
        exchangeRequest: {
          include: { skillWanted: true, skillOffered: true },
        },
        participant1: {
          select: {
            id: true,
            fullName: true,
            isSuspended: true,
            profile: { select: { department: true, year: true, avatarUrl: true } },
          },
        },
        participant2: {
          select: {
            id: true,
            fullName: true,
            isSuspended: true,
            profile: { select: { department: true, year: true, avatarUrl: true } },
          },
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    // Populate peer info, unread message count, and block status
    const formatted = await Promise.all(
      conversations.map(async (conv) => {
        const isUser1 = conv.participant1Id === userId;
        const peer = isUser1 ? conv.participant2 : conv.participant1;
        const lastMessage = conv.messages[0] || null;

        const [unreadCount, blockRecord] = await Promise.all([
          prisma.message.count({
            where: {
              conversationId: conv.id,
              senderId: peer.id,
              isRead: false,
            },
          }),
          prisma.blockedUser.findFirst({
            where: {
              OR: [
                { blockerId: userId, blockedId: peer.id },
                { blockerId: peer.id, blockedId: userId },
              ],
            },
          }),
        ]);

        return {
          id: conv.id,
          exchangeRequestId: conv.exchangeRequestId,
          exchangeStatus: conv.exchangeRequest.status,
          skillWanted: conv.exchangeRequest.skillWanted,
          skillOffered: conv.exchangeRequest.skillOffered,
          peer,
          unreadCount,
          isBlocked: Boolean(blockRecord),
          lastMessage: lastMessage
            ? {
                id: lastMessage.id,
                content: lastMessage.content,
                createdAt: lastMessage.createdAt,
                senderId: lastMessage.senderId,
                isRead: lastMessage.isRead,
              }
            : null,
          updatedAt: conv.updatedAt,
        };
      })
    );

    return successResponse(res, 'Conversations retrieved.', formatted);
  } catch (error) {
    next(error);
  }
};

export const getMessages = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    const { page = 1, limit = 50 } = req.query;

    const conversation = await getAuthorizedConversation(conversationId, req.user.id);

    const skip = (Number(page) - 1) * Number(limit);
    const take = Number(limit);

    const [total, messages] = await Promise.all([
      prisma.message.count({ where: { conversationId } }),
      prisma.message.findMany({
        where: { conversationId },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
        include: {
          sender: {
            select: { id: true, fullName: true },
          },
        },
      }),
    ]);

    // Mark unread messages sent by peer as read
    const peerId =
      conversation.participant1Id === req.user.id ? conversation.participant2Id : conversation.participant1Id;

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

    const peer = conversation.participant1Id === req.user.id ? conversation.participant2 : conversation.participant1;

    // Check block status
    const blockRecord = await prisma.blockedUser.findFirst({
      where: {
        OR: [
          { blockerId: req.user.id, blockedId: peer.id },
          { blockerId: peer.id, blockedId: req.user.id },
        ],
      },
    });

    return successResponse(res, 'Messages retrieved.', {
      conversation: {
        id: conversation.id,
        exchangeRequestId: conversation.exchangeRequestId,
        exchangeStatus: conversation.exchangeRequest.status,
        skillWanted: conversation.exchangeRequest.skillWanted,
        skillOffered: conversation.exchangeRequest.skillOffered,
        peer,
        isBlocked: Boolean(blockRecord),
      },
      messages: messages.reverse(), // Chronological display order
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

export const sendMessage = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    const { content } = req.body;
    const userId = req.user.id; // Derive sender strictly from authenticated session

    const conversation = await getAuthorizedConversation(conversationId, userId, { forSending: true });

    const message = await prisma.message.create({
      data: {
        conversationId,
        senderId: userId,
        content: content.trim(),
      },
      include: {
        sender: {
          select: { id: true, fullName: true },
        },
      },
    });

    // Update conversation updatedAt
    await prisma.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    });

    // Notify peer
    const peerId = conversation.participant1Id === userId ? conversation.participant2Id : conversation.participant1Id;
    await prisma.notification.create({
      data: {
        userId: peerId,
        title: `Message from ${req.user.fullName}`,
        message: content.length > 50 ? `${content.slice(0, 50)}...` : content,
        type: 'NEW_MESSAGE',
        link: `/student/messages?conv=${conversationId}`,
      },
    });

    // Real-time broadcast if Socket.IO is attached to Express app
    const io = req.app?.get('io');
    if (io) {
      io.to(`conversation:${conversationId}`).emit('new_message', message);
      io.to(`user:${peerId}`).emit('notification', {
        title: `New message from ${req.user.fullName}`,
        message: content.length > 50 ? `${content.slice(0, 50)}...` : content,
        conversationId,
      });
    }

    return successResponse(res, 'Message sent successfully.', message, 201);
  } catch (error) {
    next(error);
  }
};

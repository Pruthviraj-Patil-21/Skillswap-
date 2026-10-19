import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { BadRequestError, NotFoundError, ForbiddenError, ConflictError } from '../utils/errors.js';
import { successResponse } from '../utils/response.js';
import { logAudit } from '../services/audit.service.js';

export const sendRequestSchema = {
  body: z.object({
    receiverId: z.string().uuid(),
    skillWantedId: z.string().uuid(),
    skillOfferedId: z.string().uuid().optional().nullable(),
    message: z.string().max(1000).optional(),
  }),
};

export const statusUpdateSchema = {
  body: z.object({
    reason: z.string().max(500).optional(),
  }),
};

export const sendRequest = async (req, res, next) => {
  try {
    const { receiverId, skillWantedId, skillOfferedId, message } = req.body;
    const senderId = req.user.id;

    if (senderId === receiverId) {
      throw new BadRequestError('You cannot send a skill exchange request to yourself.');
    }

    // Verify receiver exists, is verified, and is not suspended
    const receiver = await prisma.user.findUnique({
      where: { id: receiverId },
      include: { profile: true },
    });

    if (!receiver || receiver.isSuspended) {
      throw new NotFoundError('Recipient student is not available.');
    }

    // Check blocks
    const isBlocked = await prisma.blockedUser.findFirst({
      where: {
        OR: [
          { blockerId: senderId, blockedId: receiverId },
          { blockerId: receiverId, blockedId: senderId },
        ],
      },
    });

    if (isBlocked) {
      throw new ForbiddenError('Unable to send request due to user preferences.');
    }

    // Verify skill wanted exists
    const skillWanted = await prisma.skill.findUnique({
      where: { id: skillWantedId },
    });
    if (!skillWanted) {
      throw new NotFoundError('Requested skill does not exist.');
    }

    // Check for duplicate ACTIVE request (PENDING or ACCEPTED)
    const activeRequest = await prisma.exchangeRequest.findFirst({
      where: {
        senderId,
        receiverId,
        skillWantedId,
        status: { in: ['PENDING', 'ACCEPTED'] },
      },
    });

    if (activeRequest) {
      throw new ConflictError('You already have an active exchange request with this student for this skill.');
    }

    const exchangeRequest = await prisma.exchangeRequest.create({
      data: {
        senderId,
        receiverId,
        skillWantedId,
        skillOfferedId: skillOfferedId || null,
        message: message?.trim() || null,
        status: 'PENDING',
      },
      include: {
        skillWanted: true,
        skillOffered: true,
        sender: {
          select: { id: true, fullName: true, profile: { select: { department: true, year: true } } },
        },
        receiver: {
          select: { id: true, fullName: true, profile: { select: { department: true, year: true } } },
        },
      },
    });

    // Notify receiver
    await prisma.notification.create({
      data: {
        userId: receiverId,
        title: 'New Skill Exchange Request',
        message: `${req.user.fullName} wants to learn ${skillWanted.name} from you!`,
        type: 'REQUEST_RECEIVED',
        link: '/student/requests/incoming',
      },
    });

    await logAudit({
      actorId: senderId,
      action: 'EXCHANGE_REQUEST_SENT',
      targetType: 'ExchangeRequest',
      targetId: exchangeRequest.id,
      details: { receiverId, skillWantedId },
      req,
    });

    return successResponse(res, 'Skill exchange request sent successfully.', exchangeRequest, 201);
  } catch (error) {
    next(error);
  }
};

export const getIncomingRequests = async (req, res, next) => {
  try {
    const requests = await prisma.exchangeRequest.findMany({
      where: { receiverId: req.user.id },
      include: {
        sender: {
          select: {
            id: true,
            fullName: true,
            email: true,
            profile: true,
          },
        },
        skillWanted: true,
        skillOffered: true,
        conversation: { select: { id: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return successResponse(res, 'Incoming requests retrieved.', requests);
  } catch (error) {
    next(error);
  }
};

export const getSentRequests = async (req, res, next) => {
  try {
    const requests = await prisma.exchangeRequest.findMany({
      where: { senderId: req.user.id },
      include: {
        receiver: {
          select: {
            id: true,
            fullName: true,
            email: true,
            profile: true,
          },
        },
        skillWanted: true,
        skillOffered: true,
        conversation: { select: { id: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return successResponse(res, 'Sent requests retrieved.', requests);
  } catch (error) {
    next(error);
  }
};

export const acceptRequest = async (req, res, next) => {
  try {
    const { requestId } = req.params;

    const exchangeRequest = await prisma.exchangeRequest.findUnique({
      where: { id: requestId },
      include: { skillWanted: true, sender: true },
    });

    if (!exchangeRequest) {
      throw new NotFoundError('Exchange request not found.');
    }

    // Only intended recipient can accept
    if (exchangeRequest.receiverId !== req.user.id) {
      throw new ForbiddenError('Only the intended recipient can accept this request.');
    }

    if (exchangeRequest.status !== 'PENDING') {
      throw new BadRequestError(`Cannot accept request in '${exchangeRequest.status}' status.`);
    }

    // Atomic transaction: update request status and create private conversation
    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.exchangeRequest.update({
        where: { id: requestId },
        data: { status: 'ACCEPTED' },
      });

      // Create conversation if not exists
      const conversation = await tx.conversation.upsert({
        where: { exchangeRequestId: requestId },
        update: {},
        create: {
          exchangeRequestId: requestId,
          participant1Id: exchangeRequest.senderId,
          participant2Id: exchangeRequest.receiverId,
        },
      });

      // Notify sender
      await tx.notification.create({
        data: {
          userId: exchangeRequest.senderId,
          title: 'Exchange Request Accepted!',
          message: `${req.user.fullName} accepted your request for ${exchangeRequest.skillWanted.name}! You can now chat privately.`,
          type: 'REQUEST_ACCEPTED',
          link: `/student/messages/${conversation.id}`,
        },
      });

      return { request: updated, conversation };
    });

    await logAudit({
      actorId: req.user.id,
      action: 'EXCHANGE_REQUEST_ACCEPTED',
      targetType: 'ExchangeRequest',
      targetId: requestId,
      req,
    });

    return successResponse(res, 'Request accepted! Private chat is now unlocked.', result);
  } catch (error) {
    next(error);
  }
};

export const declineRequest = async (req, res, next) => {
  try {
    const { requestId } = req.params;
    const { reason } = req.body;

    const exchangeRequest = await prisma.exchangeRequest.findUnique({
      where: { id: requestId },
      include: { skillWanted: true },
    });

    if (!exchangeRequest) {
      throw new NotFoundError('Exchange request not found.');
    }

    if (exchangeRequest.receiverId !== req.user.id) {
      throw new ForbiddenError('Only the intended recipient can decline this request.');
    }

    if (exchangeRequest.status !== 'PENDING') {
      throw new BadRequestError(`Cannot decline request in '${exchangeRequest.status}' status.`);
    }

    const updated = await prisma.exchangeRequest.update({
      where: { id: requestId },
      data: {
        status: 'DECLINED',
        statusReason: reason?.trim() || null,
      },
    });

    await prisma.notification.create({
      data: {
        userId: exchangeRequest.senderId,
        title: 'Request Declined',
        message: `${req.user.fullName} was unable to accept your request for ${exchangeRequest.skillWanted.name}.`,
        type: 'REQUEST_DECLINED',
        link: '/student/requests/sent',
      },
    });

    await logAudit({
      actorId: req.user.id,
      action: 'EXCHANGE_REQUEST_DECLINED',
      targetType: 'ExchangeRequest',
      targetId: requestId,
      req,
    });

    return successResponse(res, 'Request declined.', updated);
  } catch (error) {
    next(error);
  }
};

export const cancelRequest = async (req, res, next) => {
  try {
    const { requestId } = req.params;
    const { reason } = req.body;

    const exchangeRequest = await prisma.exchangeRequest.findUnique({
      where: { id: requestId },
      include: { skillWanted: true },
    });

    if (!exchangeRequest) {
      throw new NotFoundError('Exchange request not found.');
    }

    const isSender = exchangeRequest.senderId === req.user.id;
    const isReceiver = exchangeRequest.receiverId === req.user.id;

    if (!isSender && !isReceiver) {
      throw new ForbiddenError('You are not a participant in this exchange.');
    }

    if (['COMPLETED', 'DECLINED', 'CANCELLED'].includes(exchangeRequest.status)) {
      throw new BadRequestError(`Cannot cancel request in '${exchangeRequest.status}' status.`);
    }

    const updated = await prisma.exchangeRequest.update({
      where: { id: requestId },
      data: {
        status: 'CANCELLED',
        statusReason: reason?.trim() || `Cancelled by ${req.user.fullName}`,
      },
    });

    const otherParticipantId = isSender ? exchangeRequest.receiverId : exchangeRequest.senderId;
    await prisma.notification.create({
      data: {
        userId: otherParticipantId,
        title: 'Exchange Cancelled',
        message: `${req.user.fullName} has cancelled the exchange for ${exchangeRequest.skillWanted.name}.`,
        type: 'REQUEST_CANCELLED',
        link: '/student/requests/sent',
      },
    });

    await logAudit({
      actorId: req.user.id,
      action: 'EXCHANGE_REQUEST_CANCELLED',
      targetType: 'ExchangeRequest',
      targetId: requestId,
      req,
    });

    return successResponse(res, 'Request cancelled.', updated);
  } catch (error) {
    next(error);
  }
};

export const completeRequest = async (req, res, next) => {
  try {
    const { requestId } = req.params;

    const exchangeRequest = await prisma.exchangeRequest.findUnique({
      where: { id: requestId },
      include: {
        skillWanted: true,
        sender: { include: { profile: true } },
        receiver: { include: { profile: true } },
      },
    });

    if (!exchangeRequest) {
      throw new NotFoundError('Exchange request not found.');
    }

    const isSender = exchangeRequest.senderId === req.user.id;
    const isReceiver = exchangeRequest.receiverId === req.user.id;

    if (!isSender && !isReceiver) {
      throw new ForbiddenError('Only participating students can mark an exchange as completed.');
    }

    if (exchangeRequest.status !== 'ACCEPTED') {
      throw new BadRequestError(`Cannot mark request as completed from '${exchangeRequest.status}' status.`);
    }

    const updated = await prisma.$transaction(async (tx) => {
      const completed = await tx.exchangeRequest.update({
        where: { id: requestId },
        data: {
          status: 'COMPLETED',
          completedAt: new Date(),
        },
      });

      // Increment totalExchanges for both student profiles
      if (exchangeRequest.sender.profile) {
        await tx.studentProfile.update({
          where: { id: exchangeRequest.sender.profile.id },
          data: { totalExchanges: { increment: 1 } },
        });
      }

      if (exchangeRequest.receiver.profile) {
        await tx.studentProfile.update({
          where: { id: exchangeRequest.receiver.profile.id },
          data: { totalExchanges: { increment: 1 } },
        });
      }

      // Notify other participant
      const otherId = isSender ? exchangeRequest.receiverId : exchangeRequest.senderId;
      await tx.notification.create({
        data: {
          userId: otherId,
          title: 'Skill Exchange Completed!',
          message: `${req.user.fullName} confirmed completion of your exchange for ${exchangeRequest.skillWanted.name}. Please leave your feedback!`,
          type: 'REQUEST_COMPLETED',
          link: `/student/exchanges`,
        },
      });

      return completed;
    });

    await logAudit({
      actorId: req.user.id,
      action: 'EXCHANGE_REQUEST_COMPLETED',
      targetType: 'ExchangeRequest',
      targetId: requestId,
      req,
    });

    return successResponse(res, 'Skill exchange marked as completed! Both participants may now leave feedback.', updated);
  } catch (error) {
    next(error);
  }
};

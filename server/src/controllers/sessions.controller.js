import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { BadRequestError, NotFoundError, ForbiddenError } from '../utils/errors.js';
import { successResponse } from '../utils/response.js';
import { logAudit } from '../services/audit.service.js';

export const proposeSessionSchema = {
  body: z.object({
    exchangeRequestId: z.string().uuid(),
    scheduledAt: z.string().datetime().optional().nullable(),
    locationType: z.enum(['IN_PERSON', 'ONLINE']).default('ONLINE'),
    locationDetails: z.string().max(255).optional().nullable(),
    meetingUrl: z.string().url().optional().nullable().or(z.literal('')),
    notes: z.string().max(1000).optional().nullable(),
  }),
};

export const updateSessionStatusSchema = {
  body: z.object({
    status: z.enum(['CONFIRMED', 'RESCHEDULED', 'CANCELLED']),
    notes: z.string().max(500).optional(),
  }),
};

export const proposeSession = async (req, res, next) => {
  try {
    const { exchangeRequestId, scheduledAt, locationType, locationDetails, meetingUrl, notes } = req.body;
    const userId = req.user.id;

    const exchange = await prisma.exchangeRequest.findUnique({
      where: { id: exchangeRequestId },
      include: { skillWanted: true },
    });

    if (!exchange) {
      throw new NotFoundError('Exchange request not found.');
    }

    if (exchange.senderId !== userId && exchange.receiverId !== userId) {
      throw new ForbiddenError('You are not a participant in this exchange.');
    }

    if (exchange.status !== 'ACCEPTED') {
      throw new BadRequestError(`Sessions can only be coordinated for accepted exchanges (current status: ${exchange.status}).`);
    }

    const session = await prisma.sessionDetail.upsert({
      where: { exchangeRequestId },
      update: {
        proposedById: userId,
        scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
        locationType,
        locationDetails: locationDetails || null,
        meetingUrl: meetingUrl || null,
        notes: notes || null,
        status: 'PROPOSED',
      },
      create: {
        exchangeRequestId,
        proposedById: userId,
        scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
        locationType,
        locationDetails: locationDetails || null,
        meetingUrl: meetingUrl || null,
        notes: notes || null,
        status: 'PROPOSED',
      },
    });

    const peerId = exchange.senderId === userId ? exchange.receiverId : exchange.senderId;
    await prisma.notification.create({
      data: {
        userId: peerId,
        title: 'Session Proposed',
        message: `${req.user.fullName} proposed session details for ${exchange.skillWanted.name}.`,
        type: 'SESSION_SCHEDULED',
        link: `/student/messages`,
      },
    });

    await logAudit({
      actorId: userId,
      action: 'SESSION_PROPOSED',
      targetType: 'SessionDetail',
      targetId: session.id,
      req,
    });

    return successResponse(res, 'Session details proposed successfully.', session);
  } catch (error) {
    next(error);
  }
};

export const updateSessionStatus = async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const { status, notes } = req.body;
    const userId = req.user.id;

    const session = await prisma.sessionDetail.findUnique({
      where: { id: sessionId },
      include: {
        exchangeRequest: { include: { skillWanted: true } },
      },
    });

    if (!session) {
      throw new NotFoundError('Session not found.');
    }

    const exchange = session.exchangeRequest;
    if (exchange.senderId !== userId && exchange.receiverId !== userId) {
      throw new ForbiddenError('You are not a participant in this session.');
    }

    const updated = await prisma.sessionDetail.update({
      where: { id: sessionId },
      data: {
        status,
        ...(notes ? { notes } : {}),
      },
    });

    const peerId = exchange.senderId === userId ? exchange.receiverId : exchange.senderId;
    await prisma.notification.create({
      data: {
        userId: peerId,
        title: `Session ${status.charAt(0) + status.slice(1).toLowerCase()}`,
        message: `${req.user.fullName} marked the session for ${exchange.skillWanted.name} as ${status}.`,
        type: 'SESSION_UPDATED',
        link: `/student/messages`,
      },
    });

    await logAudit({
      actorId: userId,
      action: `SESSION_${status}`,
      targetType: 'SessionDetail',
      targetId: sessionId,
      req,
    });

    return successResponse(res, `Session status updated to ${status}.`, updated);
  } catch (error) {
    next(error);
  }
};

export const getSessionByExchange = async (req, res, next) => {
  try {
    const { exchangeRequestId } = req.params;

    const session = await prisma.sessionDetail.findUnique({
      where: { exchangeRequestId },
      include: {
        proposedBy: { select: { id: true, fullName: true } },
      },
    });

    return successResponse(res, 'Session retrieved.', session);
  } catch (error) {
    next(error);
  }
};

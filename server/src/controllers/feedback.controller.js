import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { BadRequestError, NotFoundError, ForbiddenError, ConflictError } from '../utils/errors.js';
import { successResponse } from '../utils/response.js';
import { logAudit } from '../services/audit.service.js';

export const submitFeedbackSchema = {
  body: z.object({
    exchangeRequestId: z.string().uuid(),
    rating: z.number().int().min(1).max(5),
    comment: z.string().max(1000).optional(),
    skillId: z.string().uuid().optional(),
  }),
};

export const submitFeedback = async (req, res, next) => {
  try {
    const { exchangeRequestId, rating, comment, skillId } = req.body;
    const authorId = req.user.id;

    const exchange = await prisma.exchangeRequest.findUnique({
      where: { id: exchangeRequestId },
      include: {
        skillWanted: true,
        skillOffered: true,
      },
    });

    if (!exchange) {
      throw new NotFoundError('Exchange request not found.');
    }

    // Must be participant
    if (exchange.senderId !== authorId && exchange.receiverId !== authorId) {
      throw new ForbiddenError('You are not a participant in this exchange.');
    }

    // Must be COMPLETED
    if (exchange.status !== 'COMPLETED') {
      throw new BadRequestError('Feedback can only be submitted once the exchange has been confirmed as COMPLETED.');
    }

    // Prevent duplicate feedback from the same author for the same exchange
    const existing = await prisma.feedback.findUnique({
      where: {
        exchangeRequestId_authorId: {
          exchangeRequestId,
          authorId,
        },
      },
    });

    if (existing) {
      throw new ConflictError('You have already submitted feedback for this completed exchange.');
    }

    const recipientId = exchange.senderId === authorId ? exchange.receiverId : exchange.senderId;
    const associatedSkillId = skillId || exchange.skillWantedId;

    const feedback = await prisma.$transaction(async (tx) => {
      const created = await tx.feedback.create({
        data: {
          exchangeRequestId,
          authorId,
          recipientId,
          rating,
          comment: comment?.trim() || null,
          skillId: associatedSkillId,
        },
      });

      // Recalculate recipient's average karmaScore
      const allRecipientFeedbacks = await tx.feedback.findMany({
        where: { recipientId },
        select: { rating: true },
      });

      const avg = allRecipientFeedbacks.reduce((sum, f) => sum + f.rating, 0) / allRecipientFeedbacks.length;

      await tx.studentProfile.updateMany({
        where: { userId: recipientId },
        data: { karmaScore: Number(avg.toFixed(2)) },
      });

      // Send notification to recipient
      await tx.notification.create({
        data: {
          userId: recipientId,
          title: 'New Feedback Received!',
          message: `${req.user.fullName} gave you a ${rating}-star review for your skill exchange!`,
          type: 'REQUEST_COMPLETED',
          link: '/student/profile',
        },
      });

      return created;
    });

    await logAudit({
      actorId: authorId,
      action: 'FEEDBACK_SUBMITTED',
      targetType: 'Feedback',
      targetId: feedback.id,
      details: { recipientId, rating },
      req,
    });

    return successResponse(res, 'Thank you! Your feedback has been recorded.', feedback, 201);
  } catch (error) {
    next(error);
  }
};

export const getStudentFeedback = async (req, res, next) => {
  try {
    const { studentId } = req.params;

    const feedbacks = await prisma.feedback.findMany({
      where: { recipientId: studentId },
      include: {
        author: { select: { fullName: true } },
        skill: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return successResponse(res, 'Student feedback retrieved.', feedbacks);
  } catch (error) {
    next(error);
  }
};

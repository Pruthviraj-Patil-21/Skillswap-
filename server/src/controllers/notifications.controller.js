import { prisma } from '../config/prisma.js';
import { successResponse } from '../utils/response.js';

export const getNotifications = async (req, res, next) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });

    const unreadCount = await prisma.notification.count({
      where: { userId: req.user.id, isRead: false },
    });

    return successResponse(res, 'Notifications retrieved.', {
      notifications,
      unreadCount,
    });
  } catch (error) {
    next(error);
  }
};

export const markAsRead = async (req, res, next) => {
  try {
    const { notificationId } = req.params;

    await prisma.notification.updateMany({
      where: {
        id: notificationId,
        userId: req.user.id,
      },
      data: { isRead: true },
    });

    return successResponse(res, 'Notification marked as read.');
  } catch (error) {
    next(error);
  }
};

export const markAllAsRead = async (req, res, next) => {
  try {
    await prisma.notification.updateMany({
      where: {
        userId: req.user.id,
        isRead: false,
      },
      data: { isRead: true },
    });

    return successResponse(res, 'All notifications marked as read.');
  } catch (error) {
    next(error);
  }
};

export const deleteNotification = async (req, res, next) => {
  try {
    const { notificationId } = req.params;

    await prisma.notification.deleteMany({
      where: {
        id: notificationId,
        userId: req.user.id,
      },
    });

    return successResponse(res, 'Notification removed.');
  } catch (error) {
    next(error);
  }
};


import { Router } from 'express';
import {
  getMyProfile,
  updateMyProfile,
  deactivateMyAccount,
  getStudentPublicProfile,
  blockUser,
  unblockUser,
  reportUser,
  getBlockedUsers,
  uploadAvatar,
  deleteAvatar,
  updateProfileSchema,
  reportUserSchema,
} from '../controllers/profile.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validator.middleware.js';
import { avatarUpload } from '../middlewares/upload.middleware.js';

const router = Router();

router.get('/me', authenticate, getMyProfile);
router.patch('/me', authenticate, validate(updateProfileSchema), updateMyProfile);
router.put('/me', authenticate, validate(updateProfileSchema), updateMyProfile);
router.post('/avatar', authenticate, avatarUpload.single('avatar'), uploadAvatar);
router.delete('/avatar', authenticate, deleteAvatar);
router.delete('/me', authenticate, deactivateMyAccount);
router.get('/student/:studentId', authenticate, getStudentPublicProfile);
router.get('/blocked', authenticate, getBlockedUsers);
router.post('/block/:targetUserId', authenticate, blockUser);
router.delete('/block/:targetUserId', authenticate, unblockUser);
router.post('/report', authenticate, validate(reportUserSchema), reportUser);

export default router;


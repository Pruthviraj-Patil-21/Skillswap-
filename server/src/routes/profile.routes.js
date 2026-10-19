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
  updateProfileSchema,
  reportUserSchema,
} from '../controllers/profile.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validator.middleware.js';

const router = Router();

router.get('/me', authenticate, getMyProfile);
router.patch('/me', authenticate, validate(updateProfileSchema), updateMyProfile);
router.put('/me', authenticate, validate(updateProfileSchema), updateMyProfile);
router.delete('/me', authenticate, deactivateMyAccount);
router.get('/student/:studentId', authenticate, getStudentPublicProfile);
router.get('/blocked', authenticate, getBlockedUsers);
router.post('/block/:targetUserId', authenticate, blockUser);
router.delete('/block/:targetUserId', authenticate, unblockUser);
router.post('/report', authenticate, validate(reportUserSchema), reportUser);

export default router;


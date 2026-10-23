import { Router } from 'express';
import {
  proposeSession,
  updateSessionStatus,
  getSessionByExchange,
  proposeSessionSchema,
  updateSessionStatusSchema,
} from '../controllers/sessions.controller.js';
import { authenticate, requireVerified } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validator.middleware.js';

const router = Router();

router.post('/', authenticate, requireVerified, validate(proposeSessionSchema), proposeSession);
router.post('/propose', authenticate, requireVerified, validate(proposeSessionSchema), proposeSession);
router.patch('/:sessionId/status', authenticate, requireVerified, validate(updateSessionStatusSchema), updateSessionStatus);
router.get('/exchange/:exchangeRequestId', authenticate, getSessionByExchange);

export default router;

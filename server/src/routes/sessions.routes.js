import { Router } from 'express';
import {
  proposeSession,
  updateSessionStatus,
  getSessionByExchange,
  proposeSessionSchema,
  updateSessionStatusSchema,
} from '../controllers/sessions.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validator.middleware.js';

const router = Router();

router.post('/', authenticate, validate(proposeSessionSchema), proposeSession);
router.post('/propose', authenticate, validate(proposeSessionSchema), proposeSession);
router.patch('/:sessionId/status', authenticate, validate(updateSessionStatusSchema), updateSessionStatus);
router.get('/exchange/:exchangeRequestId', authenticate, getSessionByExchange);

export default router;

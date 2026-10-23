import { Router } from 'express';
import {
  getConversations,
  getMessages,
  sendMessage,
  sendMessageSchema,
} from '../controllers/chat.controller.js';
import { authenticate, requireVerified } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validator.middleware.js';

const router = Router();

router.get('/conversations', authenticate, getConversations);
router.get('/conversations/:conversationId/messages', authenticate, getMessages);
router.post('/conversations/:conversationId/messages', authenticate, requireVerified, validate(sendMessageSchema), sendMessage);

export default router;

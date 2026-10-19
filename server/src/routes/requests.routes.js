import { Router } from 'express';
import {
  sendRequest,
  getIncomingRequests,
  getSentRequests,
  acceptRequest,
  declineRequest,
  cancelRequest,
  completeRequest,
  sendRequestSchema,
  statusUpdateSchema,
} from '../controllers/requests.controller.js';
import { authenticate, requireVerified } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validator.middleware.js';

const router = Router();

router.post('/', authenticate, requireVerified, validate(sendRequestSchema), sendRequest);
router.get('/incoming', authenticate, getIncomingRequests);
router.get('/sent', authenticate, getSentRequests);
router.post('/:requestId/accept', authenticate, requireVerified, acceptRequest);
router.patch('/:requestId/accept', authenticate, requireVerified, acceptRequest);
router.post('/:requestId/decline', authenticate, validate(statusUpdateSchema), declineRequest);
router.patch('/:requestId/decline', authenticate, validate(statusUpdateSchema), declineRequest);
router.post('/:requestId/cancel', authenticate, validate(statusUpdateSchema), cancelRequest);
router.patch('/:requestId/cancel', authenticate, validate(statusUpdateSchema), cancelRequest);
router.post('/:requestId/complete', authenticate, completeRequest);
router.patch('/:requestId/complete', authenticate, completeRequest);

export default router;

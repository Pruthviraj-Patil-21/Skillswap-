import { Router } from 'express';
import {
  submitFeedback,
  getStudentFeedback,
  submitFeedbackSchema,
} from '../controllers/feedback.controller.js';
import { authenticate, requireVerified } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validator.middleware.js';

const router = Router();

router.post('/', authenticate, requireVerified, validate(submitFeedbackSchema), submitFeedback);
router.get('/student/:studentId', getStudentFeedback);

export default router;

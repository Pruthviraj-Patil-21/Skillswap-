import { Router } from 'express';
import {
  register,
  login,
  getMe,
  forgotPassword,
  resetPassword,
  getCollegeConfig,
  registerSchema,
  loginSchema,
} from '../controllers/auth.controller.js';
import { validate } from '../middlewares/validator.middleware.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { verificationDocumentUpload } from '../middlewares/verificationUpload.middleware.js';

const router = Router();

router.get('/college-config', getCollegeConfig);
router.post(
  '/register',
  (req, res, next) => {
    if (req.headers['content-type']?.includes('multipart/form-data')) {
      return verificationDocumentUpload.single('document')(req, res, (err) => {
        if (err) return next(err);
        next();
      });
    }
    next();
  },
  validate(registerSchema),
  register
);
router.post('/login', validate(loginSchema), login);
router.get('/me', authenticate, getMe);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

export default router;


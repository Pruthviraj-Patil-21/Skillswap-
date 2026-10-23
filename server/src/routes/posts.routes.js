import { Router } from 'express';
import {
  getPosts,
  getPostById,
  createPost,
  updatePost,
  deletePost,
  toggleLikePost,
  addComment,
  deleteComment,
  uploadPostMedia,
  createPostSchema,
  updatePostSchema,
  createCommentSchema,
} from '../controllers/posts.controller.js';
import { authenticate, optionalAuthenticate, requireVerified } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validator.middleware.js';
import { postMediaUpload } from '../middlewares/upload.middleware.js';

const router = Router();

// Feed & post retrieval
router.get('/', optionalAuthenticate, getPosts);
router.get('/:postId', optionalAuthenticate, getPostById);

// Create post
router.post('/', authenticate, requireVerified, validate(createPostSchema), createPost);

// Update / delete post
router.patch('/:postId', authenticate, validate(updatePostSchema), updatePost);
router.put('/:postId', authenticate, validate(updatePostSchema), updatePost);
router.delete('/:postId', authenticate, deletePost);

// Like / unlike
router.post('/:postId/like', authenticate, toggleLikePost);

// Comments
router.post('/:postId/comments', authenticate, requireVerified, validate(createCommentSchema), addComment);
router.delete('/:postId/comments/:commentId', authenticate, deleteComment);

// Media upload (up to 4 images/videos)
router.post('/media', authenticate, requireVerified, postMediaUpload.array('media', 4), uploadPostMedia);

export default router;

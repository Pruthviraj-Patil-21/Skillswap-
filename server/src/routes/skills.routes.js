import { Router } from 'express';
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getSkills,
  getSkillById,
  createSkill,
  updateSkill,
  deleteSkill,
  addUserSkill,
  updateUserSkill,
  removeUserSkill,
  discoverSkills,
  getRecommendations,
  createCategorySchema,
  updateCategorySchema,
  createSkillSchema,
  updateSkillSchema,
  addUserSkillSchema,
  updateUserSkillSchema,
} from '../controllers/skills.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { requireRoles } from '../middlewares/rbac.middleware.js';
import { validate } from '../middlewares/validator.middleware.js';

const router = Router();

// Category CRUD
router.get('/categories', getCategories);
router.post('/categories', authenticate, requireRoles('PLATFORM_ADMIN', 'COLLEGE_ADMIN', 'TECHNICAL_ADMIN'), validate(createCategorySchema), createCategory);
router.patch('/categories/:categoryId', authenticate, requireRoles('PLATFORM_ADMIN', 'COLLEGE_ADMIN', 'TECHNICAL_ADMIN'), validate(updateCategorySchema), updateCategory);
router.delete('/categories/:categoryId', authenticate, requireRoles('PLATFORM_ADMIN', 'COLLEGE_ADMIN', 'TECHNICAL_ADMIN'), deleteCategory);

// Skills Discovery & Recommendations
router.get('/discover', discoverSkills);
router.get('/recommendations', authenticate, getRecommendations);

// Skills Listing CRUD
router.get('/', getSkills);
router.get('/:skillId', getSkillById);
router.post('/', authenticate, validate(createSkillSchema), createSkill);
router.patch('/:skillId', authenticate, requireRoles('PLATFORM_ADMIN', 'COLLEGE_ADMIN', 'TECHNICAL_ADMIN'), validate(updateSkillSchema), updateSkill);
router.delete('/:skillId', authenticate, requireRoles('PLATFORM_ADMIN', 'COLLEGE_ADMIN', 'TECHNICAL_ADMIN'), deleteSkill);

// Student User Skill Offerings & Wants CRUD
router.post('/my-skills', authenticate, validate(addUserSkillSchema), addUserSkill);
router.patch('/my-skills/:userSkillId', authenticate, validate(updateUserSkillSchema), updateUserSkill);
router.delete('/my-skills/:userSkillId', authenticate, removeUserSkill);

export default router;


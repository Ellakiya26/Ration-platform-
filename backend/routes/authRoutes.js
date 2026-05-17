import express from 'express';
import { login, getMe, createUser } from '../controllers/authController.js';
import { protect, restrictTo } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/login',       login);
router.get('/me',           protect, getMe);
router.post('/create-user', protect, restrictTo('officer', 'admin'), createUser);

export default router;

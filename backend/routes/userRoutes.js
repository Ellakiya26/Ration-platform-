import express from 'express';
import { getAllUsers, toggleUserStatus, updateMe } from '../controllers/userController.js';
import { protect, restrictTo } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(protect);

router.get('/', restrictTo('officer', 'admin'), getAllUsers);
router.patch('/me', updateMe);
router.patch('/:id/status', restrictTo('admin'), toggleUserStatus);

export default router;

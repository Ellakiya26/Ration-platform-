import express from 'express';
import {
  getSlotOptions,
  createMultipleBooking,
  createBooking,
  getMyBookings,
  getAllBookings,
  updateSlotStatus,
  getStats,
} from '../controllers/bookingController.js';
import { protect, restrictTo } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect); // all routes require login

router.get('/slots',    getSlotOptions);
router.get('/mine',     getMyBookings);
router.get('/stats',    restrictTo('officer', 'admin'), getStats);
router.get('/',         restrictTo('officer', 'admin'), getAllBookings);

router.post('/multiple', createMultipleBooking);
router.post('/',         createBooking);

router.patch('/:id/status', restrictTo('officer', 'admin'), updateSlotStatus);

export default router;
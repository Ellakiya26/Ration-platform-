import express from 'express';
import {
  createComplaint, getMyComplaints, getAllComplaints,
  reviewComplaint, getComplaintStats,
} from '../controllers/complaintController.js';
import { protect, restrictTo } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(protect);

router.get('/stats', restrictTo('admin'),   getComplaintStats);
router.get('/mine',  restrictTo('officer'), getMyComplaints);
router.post('/',     restrictTo('officer'), createComplaint);
router.get('/',      restrictTo('admin'),   getAllComplaints);
router.patch('/:id/review', restrictTo('admin'), reviewComplaint);

export default router;

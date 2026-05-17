import express from 'express';
import {
  getAllInventory, getCurrentInventory, createInventory, updateInventory, deleteInventory
} from '../controllers/inventoryController.js';
import { protect, restrictTo } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(protect);

router.get('/current', getCurrentInventory);
router.get('/', getAllInventory);
router.post('/', restrictTo('officer', 'admin'), createInventory);
router.patch('/:id', restrictTo('officer', 'admin'), updateInventory);
router.delete('/:id', restrictTo('admin'), deleteInventory);

export default router;


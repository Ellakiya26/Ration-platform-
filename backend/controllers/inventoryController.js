import Inventory from '../models/Inventory.js';
import AppError from '../utils/AppError.js';
import catchAsync from '../utils/catchAsync.js';

// GET /api/inventory
export const getAllInventory = catchAsync(async (req, res) => {
  const { month, year } = req.query;
  const filter = {};
  if (month) filter.month = Number(month);
  if (year) filter.year = Number(year);

  const items = await Inventory.find(filter).sort({ year: -1, month: -1 });
  res.status(200).json({ status: 'success', results: items.length, data: { items } });
});

// GET /api/inventory/current
export const getCurrentInventory = catchAsync(async (req, res) => {
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  const item = await Inventory.findOne({ month, year });
  res.status(200).json({ status: 'success', data: { item: item || null } });
});

// POST /api/inventory
export const createInventory = catchAsync(async (req, res, next) => {
  const { itemName, totalQuantity, month, year, unit, description } = req.body;
  const existing = await Inventory.findOne({ itemName, month, year });
  if (existing) return next(new AppError('Inventory for this item and month already exists.', 409));

  const item = await Inventory.create({ itemName, totalQuantity, month, year, unit, description });
  res.status(201).json({ status: 'success', data: { item } });
});

// PATCH /api/inventory/:id
export const updateInventory = catchAsync(async (req, res, next) => {
  const { totalQuantity, itemName, unit, description } = req.body;
  const item = await Inventory.findById(req.params.id);
  if (!item) return next(new AppError('Inventory item not found.', 404));

  if (totalQuantity !== undefined) {
    if (totalQuantity < item.allocatedQuantity) {
      return next(new AppError(`Cannot reduce below already allocated quantity (${item.allocatedQuantity}).`, 400));
    }
    item.totalQuantity = totalQuantity;
  }
  if (itemName) item.itemName = itemName;
  if (unit) item.unit = unit;
  if (description) item.description = description;

  await item.save();
  res.status(200).json({ status: 'success', data: { item } });
});

// DELETE /api/inventory/:id
export const deleteInventory = catchAsync(async (req, res, next) => {
  const item = await Inventory.findById(req.params.id);
  if (!item) return next(new AppError('Inventory item not found.', 404));
  if (item.allocatedQuantity > 0) {
    return next(new AppError('Cannot delete inventory with active allocations.', 400));
  }
  await item.deleteOne();
  res.status(204).json({ status: 'success', data: null });
});

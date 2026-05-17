import Slot      from '../models/Slot.js';
import Inventory from '../models/Inventory.js';
import AppError  from '../utils/AppError.js';
import catchAsync from '../utils/catchAsync.js';
import { getSlotDates, getAvailableSlots, autoExpireSlots } from '../utils/slotDates.js';

const TRANSITIONS = {
  Pending:     ['Ready', 'Cancelled'],
  Ready:       ['Picked Up', 'Cancelled'],
  'Picked Up': [],
  Cancelled:   [],
};

// GET /api/bookings/slots
export const getSlotOptions = catchAsync(async (req, res) => {
  const now   = new Date();
  const month = now.getMonth() + 1;
  const year  = now.getFullYear();
  await autoExpireSlots(Slot);
  const slots = getAvailableSlots(month, year);
  res.status(200).json({ status: 'success', data: { slots, month, year } });
});

// POST /api/bookings/multiple — cart booking
export const createMultipleBooking = catchAsync(async (req, res, next) => {
  const userId                       = req.user._id;
  const { inventoryIds, slotNumber } = req.body;
  const now   = new Date();
  const month = now.getMonth() + 1;
  const year  = now.getFullYear();

  if (!inventoryIds || !Array.isArray(inventoryIds) || inventoryIds.length === 0)
    return next(new AppError('Please add at least one item to your cart.', 400));

  if (!slotNumber || ![1, 2, 3].includes(Number(slotNumber)))
    return next(new AppError('Please select a valid slot (1, 2, or 3).', 400));

  const existing = await Slot.findOne({ userId, month, year });
  if (existing)
    return next(new AppError('You have already booked a slot for this month.', 409));

  const { pickupStart, pickupDeadline } = getSlotDates(Number(slotNumber), month, year);
  if (now > pickupDeadline)
    return next(new AppError('This slot has already expired. Please choose another slot.', 400));

  const inventoryList = await Inventory.find({ _id: { $in: inventoryIds } });
  if (inventoryList.length === 0)
    return next(new AppError('No valid inventory items found.', 404));

  for (const inv of inventoryList) {
    if (inv.allocatedQuantity >= inv.totalQuantity)
      return next(new AppError(`"${inv.itemName}" is out of stock.`, 409));
  }

  // Calculate total amount
  const totalAmount = inventoryList.reduce((sum, inv) => sum + (inv.pricePerUnit || 0), 0);

  const slot = await Slot.create({
    userId,
    inventoryItems: inventoryList.map(i => i._id),
    inventoryId:    inventoryList[0]._id,
    slotNumber:     Number(slotNumber),
    pickupStart,
    pickupDeadline,
    totalAmount,
    month, year,
    status: 'Pending',
  });

  for (const inv of inventoryList) {
    inv.allocatedQuantity += 1;
    await inv.save();
  }

  const populated = await Slot.findById(slot._id)
    .populate('inventoryItems')
    .populate('inventoryId');

  res.status(201).json({ status: 'success', data: { slot: populated } });
});

// POST /api/bookings — single booking
export const createBooking = catchAsync(async (req, res, next) => {
  const userId           = req.user._id;
  const { slotNumber = 1 } = req.body;
  const now   = new Date();
  const month = now.getMonth() + 1;
  const year  = now.getFullYear();

  const existing = await Slot.findOne({ userId, month, year });
  if (existing)
    return next(new AppError('You have already booked a slot for this month.', 409));

  const inventory = await Inventory.findOne({ month, year });
  if (!inventory)
    return next(new AppError('No inventory configured for this month yet.', 404));
  if (inventory.allocatedQuantity >= inventory.totalQuantity)
    return next(new AppError('All slots for this month are fully allocated.', 409));

  const { pickupStart, pickupDeadline } = getSlotDates(Number(slotNumber), month, year);
  if (now > pickupDeadline)
    return next(new AppError('This slot has already expired.', 400));

  const totalAmount = inventory.pricePerUnit || 0;

  const slot = await Slot.create({
    userId,
    inventoryId:    inventory._id,
    inventoryItems: [inventory._id],
    slotNumber:     Number(slotNumber),
    pickupStart,
    pickupDeadline,
    totalAmount,
    month, year,
    status: 'Pending',
  });

  inventory.allocatedQuantity += 1;
  await inventory.save();

  const populated = await slot.populate('inventoryId');
  res.status(201).json({ status: 'success', data: { slot: populated } });
});

// GET /api/bookings/mine
export const getMyBookings = catchAsync(async (req, res) => {
  await autoExpireSlots(Slot);
  const slots = await Slot.find({ userId: req.user._id })
    .populate('inventoryId',    'itemName totalQuantity unit month year pricePerUnit')
    .populate('inventoryItems', 'itemName totalQuantity unit month year pricePerUnit')
    .sort({ year: -1, month: -1 });
  res.status(200).json({ status: 'success', results: slots.length, data: { slots } });
});

// GET /api/bookings
export const getAllBookings = catchAsync(async (req, res) => {
  await autoExpireSlots(Slot);
  const { month, year, status } = req.query;
  const filter = {};
  if (month)  filter.month  = Number(month);
  if (year)   filter.year   = Number(year);
  if (status) filter.status = status;

  const slots = await Slot.find(filter)
    .populate('userId',         'name email rationCardNumber phone address familySize')
    .populate('inventoryId',    'itemName unit totalQuantity pricePerUnit')
    .populate('inventoryItems', 'itemName unit pricePerUnit')
    .sort({ bookedAt: -1 });

  res.status(200).json({ status: 'success', results: slots.length, data: { slots } });
});

// PATCH /api/bookings/:id/status
export const updateSlotStatus = catchAsync(async (req, res, next) => {
  const { status, notes } = req.body;
  const slot = await Slot.findById(req.params.id);
  if (!slot) return next(new AppError('Slot not found.', 404));

  if (!TRANSITIONS[slot.status]?.includes(status))
    return next(new AppError(`Cannot transition from "${slot.status}" to "${status}".`, 400));

  slot.status = status;
  if (status === 'Picked Up') slot.pickedUpAt = new Date();
  if (notes) slot.notes = notes;
  await slot.save();

  const updated = await slot.populate([
    { path: 'userId',         select: 'name email rationCardNumber phone' },
    { path: 'inventoryId',    select: 'itemName unit pricePerUnit' },
    { path: 'inventoryItems', select: 'itemName unit pricePerUnit' },
  ]);

  res.status(200).json({ status: 'success', data: { slot: updated } });
});

// GET /api/bookings/stats
export const getStats = catchAsync(async (req, res) => {
  const now   = new Date();
  const month = now.getMonth() + 1;
  const year  = now.getFullYear();

  const [totalBookings, statusBreakdown, inventory, revenueData] = await Promise.all([
    Slot.countDocuments({ month, year }),
    Slot.aggregate([
      { $match: { month, year } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Inventory.findOne({ month, year }),
    Slot.aggregate([
      { $match: { month, year, status: { $ne: 'Cancelled' } } },
      { $group: { _id: null, totalRevenue: { $sum: '$totalAmount' } } },
    ]),
  ]);

  const statusMap    = {};
  statusBreakdown.forEach(({ _id, count }) => (statusMap[_id] = count));
  const totalRevenue = revenueData[0]?.totalRevenue || 0;

  res.status(200).json({
    status: 'success',
    data: { month, year, totalBookings, statusBreakdown: statusMap, inventory: inventory || null, totalRevenue },
  });
});

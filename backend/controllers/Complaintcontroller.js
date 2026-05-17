import Complaint from '../models/Complaint.js';
import Inventory from '../models/Inventory.js';
import AppError  from '../utils/AppError.js';
import catchAsync from '../utils/catchAsync.js';

// POST /api/complaints — Officer files complaint
export const createComplaint = catchAsync(async (req, res, next) => {
  const {
    inventoryId, productName, originalQuantity, lossQuantity,
    reasonForLoss, problemStatement, incidentDate, incidentTime, proofFiles,
  } = req.body;

  // Validate mandatory fields
  if (!productName)      return next(new AppError('Product name is required.', 400));
  if (!originalQuantity) return next(new AppError('Original quantity is required.', 400));
  if (!lossQuantity)     return next(new AppError('Loss quantity is required.', 400));
  if (!reasonForLoss)    return next(new AppError('Reason for loss is required.', 400));
  if (!problemStatement) return next(new AppError('Problem statement is required.', 400));
  if (!incidentDate)     return next(new AppError('Incident date is required.', 400));
  if (!incidentTime)     return next(new AppError('Incident time is required.', 400));

  if (!proofFiles || proofFiles.length === 0)
    return next(new AppError('At least one proof image or video is required.', 400));

  if (Number(lossQuantity) > Number(originalQuantity))
    return next(new AppError('Loss quantity cannot exceed original quantity.', 400));

  const now = new Date();

  const complaint = await Complaint.create({
    officerId:        req.user._id,
    inventoryId:      inventoryId || null,
    productName:      productName.trim(),
    originalQuantity: Number(originalQuantity),
    lossQuantity:     Number(lossQuantity),
    reasonForLoss:    reasonForLoss.trim(),
    problemStatement: problemStatement.trim(),
    incidentDate:     new Date(incidentDate),
    incidentTime,
    proofFiles,
    month: now.getMonth() + 1,
    year:  now.getFullYear(),
  });

  const populated = await complaint.populate([
    { path: 'officerId',   select: 'name email rationCardNumber' },
    { path: 'inventoryId', select: 'itemName unit totalQuantity' },
  ]);

  res.status(201).json({ status: 'success', data: { complaint: populated } });
});

// GET /api/complaints/mine — Officer's own complaints
export const getMyComplaints = catchAsync(async (req, res) => {
  const complaints = await Complaint.find({ officerId: req.user._id })
    .populate('inventoryId', 'itemName unit')
    .populate('reviewedBy',  'name')
    .sort({ createdAt: -1 });
  res.status(200).json({ status: 'success', results: complaints.length, data: { complaints } });
});

// GET /api/complaints — Admin sees all
export const getAllComplaints = catchAsync(async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (status && status !== 'all') filter.status = status;

  const complaints = await Complaint.find(filter)
    .populate('officerId',   'name email rationCardNumber')
    .populate('inventoryId', 'itemName unit totalQuantity')
    .populate('reviewedBy',  'name')
    .sort({ createdAt: -1 });

  res.status(200).json({ status: 'success', results: complaints.length, data: { complaints } });
});

// PATCH /api/complaints/:id/review — Admin reviews
export const reviewComplaint = catchAsync(async (req, res, next) => {
  const { status, adminNote } = req.body;

  const allowed = ['Under Analysis', 'Approved', 'Rejected'];
  if (!allowed.includes(status))
    return next(new AppError('Status must be Under Analysis, Approved, or Rejected.', 400));

  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) return next(new AppError('Complaint not found.', 404));

  if (complaint.status === 'Approved' || complaint.status === 'Rejected')
    return next(new AppError('This complaint is already finalised.', 400));

  complaint.status     = status;
  complaint.adminNote  = adminNote || '';
  complaint.reviewedBy = req.user._id;
  complaint.reviewedAt = new Date();
  await complaint.save();

  // If approved → reduce inventory
  if (status === 'Approved' && complaint.inventoryId) {
    const inv = await Inventory.findById(complaint.inventoryId);
    if (inv) {
      inv.totalQuantity = Math.max(0, inv.totalQuantity - complaint.lossQuantity);
      await inv.save();
    }
  }

  const updated = await complaint.populate([
    { path: 'officerId',   select: 'name email' },
    { path: 'inventoryId', select: 'itemName unit' },
    { path: 'reviewedBy',  select: 'name' },
  ]);

  res.status(200).json({ status: 'success', data: { complaint: updated } });
});

// GET /api/complaints/stats
export const getComplaintStats = catchAsync(async (req, res) => {
  const stats = await Complaint.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 }, totalLoss: { $sum: '$lossQuantity' } } }
  ]);
  const map = {};
  stats.forEach(({ _id, count, totalLoss }) => { map[_id] = { count, totalLoss }; });
  res.status(200).json({ status: 'success', data: { stats: map } });
});

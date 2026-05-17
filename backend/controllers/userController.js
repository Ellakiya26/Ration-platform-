import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import catchAsync from '../utils/catchAsync.js';

// GET /api/users
export const getAllUsers = catchAsync(async (req, res) => {
  const { role } = req.query;
  const filter = {};
  if (role) filter.role = role;
  const users = await User.find(filter).sort({ createdAt: -1 });
  res.status(200).json({ status: 'success', results: users.length, data: { users } });
});

// PATCH /api/users/:id/status
export const toggleUserStatus = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.params.id);
  if (!user) return next(new AppError('User not found.', 404));
  user.isActive = !user.isActive;
  await user.save();
  res.status(200).json({ status: 'success', data: { user } });
});

// PATCH /api/users/me
export const updateMe = catchAsync(async (req, res) => {
  const { name, phone, address, familySize } = req.body;
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { name, phone, address, familySize },
    { new: true, runValidators: true }
  );
  res.status(200).json({ status: 'success', data: { user } });
});

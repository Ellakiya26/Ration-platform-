import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import catchAsync from '../utils/catchAsync.js';

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });

const sendToken = (user, statusCode, res) => {
  const token = signToken(user._id);
  const userObj = user.toObject();
  delete userObj.passwordHash;
  res.status(statusCode).json({ status: 'success', token, data: { user: userObj } });
};

// LOGIN or AUTO-REGISTER
// If user exists → verify phone → login
// If user doesn't exist → create new account → login
export const login = catchAsync(async (req, res, next) => {
  const { rationCardNumber, phone, name } = req.body;

  if (!rationCardNumber || !phone)
    return next(new AppError('Please provide your Ration Card Number and Phone Number.', 400));

  const cleanCard  = rationCardNumber.trim().toUpperCase();
  const cleanPhone = phone.trim().replace(/\s+/g, '');

  // Find existing user
  const existingUser = await User.findOne({
    rationCardNumber: { $regex: new RegExp(`^${cleanCard}$`, 'i') }
  });

  if (existingUser) {
    // User exists — verify phone
    const storedPhone = (existingUser.phone || '').trim().replace(/\s+/g, '');

    if (storedPhone !== cleanPhone)
      return next(new AppError('Incorrect Phone Number for this Ration Card.', 401));

    if (!existingUser.isActive)
      return next(new AppError('Your account has been deactivated. Contact your officer.', 401));

    return sendToken(existingUser, 200, res);
  }

  // User doesn't exist — auto create as beneficiary
  const newUser = await User.create({
    name:             name?.trim() || `User ${cleanCard}`,
    email:            `${cleanCard.replace(/\//g, '-')}@rationnet.local`,
    passwordHash:     'NOT_USED',
    rationCardNumber: cleanCard,
    phone:            cleanPhone,
    role:             'beneficiary',
    isActive:         true,
    familySize:       1,
  });

  return sendToken(newUser, 201, res);
});

export const getMe = catchAsync(async (req, res) => {
  const user = await User.findById(req.user._id);
  res.status(200).json({ status: 'success', data: { user } });
});

export const createUser = catchAsync(async (req, res, next) => {
  const { name, email, rationCardNumber, phone, address, familySize, role } = req.body;

  if (!name || !rationCardNumber || !phone)
    return next(new AppError('Name, Ration Card Number and Phone are required.', 400));

  const existing = await User.findOne({
    rationCardNumber: { $regex: new RegExp(`^${rationCardNumber.trim()}$`, 'i') }
  });
  if (existing)
    return next(new AppError('A user with this Ration Card Number already exists.', 409));

  const allowedRoles = ['beneficiary', 'officer', 'admin'];
  const userRole = allowedRoles.includes(role) ? role : 'beneficiary';

  const user = await User.create({
    name,
    email: email || `${rationCardNumber.replace(/\//g, '-')}@rationnet.local`,
    passwordHash: 'NOT_USED',
    rationCardNumber: rationCardNumber.trim().toUpperCase(),
    phone: phone.trim(),
    address,
    familySize,
    role: userRole,
    isActive: true,
  });

  res.status(201).json({ status: 'success', data: { user } });
});

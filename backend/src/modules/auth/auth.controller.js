const { User } = require('../../database/models'); // Sequelize User model
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { signAccessToken, signSignupToken, verifySignupToken } = require('./auth.util');
const authService = require('./auth.service');
const catchAsync = require('../../utils/catchAsync');
const { v4: uuidv4 } = require('uuid');
const { saveBase64Image } = require('../../utils/fileUpload');
const { sendResetPasswordEmail } = require('../../services/email/email.service');


//////////////////////
// Sign In
//////////////////////
exports.signin = catchAsync(async (req, res) => {
  const user = await authService.signin(req.body);
  const token = signAccessToken(user);
  const roles = user.Roles?.map(r => r.name) || [];

  res.set({
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Origin': process.env.FRONTEND_URL || 'http://localhost:5173'
  });

  res.json({
    accessToken: token,
    user: {
      id: user.id,
      firstName: user.first_name,
      lastName: user.last_name,
      email: user.email,
      profileImage: user.profile_image,
      roles,
    },
  });
});

//////////////////////
// Get Current User
//////////////////////
exports.me = catchAsync(async (req, res) => {
  const user = await User.findByPk(req.user.id, {
    attributes: ['id', 'email', 'first_name', 'last_name', 'profile_image'],
  });

  if (!user) throw new Error('User not found');

  res.json({
    user: {
      id: user.id,
      firstName: user.first_name,
      lastName: user.last_name,
      email: user.email,
      profileImage: user.profile_image,
      roles: req.user.roles,
    },
  });
});

//////////////////////
// Forgot Password
//////////////////////
exports.forgotPassword = catchAsync(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ where: { email, deleted: false } });

  if (!user) return res.json({ message: 'If the email exists, a reset link has been sent.' });

  const token = jwt.sign({ userId: user.id }, process.env.JWT_RESET_SECRET, { expiresIn: '18h' });
  await sendResetPasswordEmail(user, token);

  res.json({ message: 'If the email exists, a reset link has been sent.' });
});

//////////////////////
// Verify Reset Token
//////////////////////
exports.verifyResetToken = catchAsync(async (req, res) => {
  const { token } = req.query;
  try {
    const decoded = jwt.verify(token, process.env.JWT_RESET_SECRET);
    res.json({ valid: true, userId: decoded.userId });
  } catch {
    res.status(400).json({ message: 'Invalid or expired token' });
  }
});

//////////////////////
// Reset Password
//////////////////////
exports.resetPassword = catchAsync(async (req, res) => {
  const { token, newPassword } = req.body;
  try {
    const decoded = jwt.verify(token, process.env.JWT_RESET_SECRET);
    const hashed = await bcrypt.hash(newPassword, 10);
    await User.update({ password: hashed }, { where: { id: decoded.userId } });
    res.json({ message: 'Password reset successful' });
  } catch {
    res.status(400).json({ message: 'Invalid or expired token' });
  }
});

//////////////////////
// Sign Out
//////////////////////
exports.signout = catchAsync(async (req, res) => {
  res.status(204).send();
});

//////////////////////
// Signup Token & Complete Signup
//////////////////////
exports.validateSignupToken = catchAsync(async (req, res) => {
  const { token } = req.params;
  let userId;

  try {
    const decoded = verifySignupToken(token);
    userId = decoded.sub;
  } catch {
    return res.status(400).json({ message: 'Invalid or expired signup link' });
  }

  const activeUser = await User.findOne({ where: { id: userId, status: 'active', deleted: false } });
  if (activeUser) return res.status(409).json({ message: 'Already signed up' });

  const user = await User.findOne({ where: { id: userId, status: 'pending', deleted: false } });
  if (!user) return res.status(400).json({ message: 'Invalid or expired signup link' });

  res.json({
    firstName: user.first_name,
    lastName: user.last_name,
    email: user.email,
    profileImage: user.profile_image
  });
});

exports.completeSignup = catchAsync(async (req, res) => {
  const { token } = req.params;
  const { firstName, lastName, password, profileImage } = req.body;
  let userId;

  try {
    const decoded = verifySignupToken(token);
    userId = decoded.sub;
  } catch {
    return res.status(400).json({ message: 'Invalid or expired signup link' });
  }

  const user = await User.findOne({ where: { id: userId, status: 'pending', deleted: false } });
  if (!user) return res.status(400).json({ message: 'Invalid or expired signup link' });

  const hashedPassword = await bcrypt.hash(password, 10);

  user.first_name = firstName || user.first_name;
  user.last_name = lastName || user.last_name;
  user.password = hashedPassword;
  user.status = 'active';

  if (profileImage) {
    const imagePath = saveBase64Image(profileImage, 'public/images/profiles');
    if (imagePath) user.profile_image = imagePath.replace(/^\/public/, '');
  }

  user.updated_at = new Date();
  await user.save();

  res.status(200).json({ message: 'Signup complete. Please login.' });
});

//////////////////////
// General Signup
//////////////////////
exports.signup = catchAsync(async (req, res) => {
  const { firstName, lastName, email, password, profileImage } = req.body;
  let imagePath = null;

  if (profileImage) {
    const savedPath = saveBase64Image(profileImage, 'public/images/profiles');
    if (savedPath) imagePath = savedPath.replace(/^\/public/, '');
  }

  const newUser = await authService.signup({
    firstName,
    lastName,
    email,
    password,
    profileImage: imagePath,
  });

  res.status(201).json({ message: 'User registered successfully', userId: newUser.id });
});

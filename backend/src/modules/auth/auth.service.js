const bcrypt = require('bcrypt');
const { User, Role, UserRole } = require('../../database/models');
const ApiError = require('../../utils/ApiError');
const { signResetToken, verifyResetToken } = require('./auth.util');

async function signin({ email, password }) {
  // Find user with roles
  const user = await User.findOne({ 
    where: { 
      email: email.toLowerCase().trim(),
      deleted: false 
    }, 
    include: [{ model: Role, through: { attributes: [] } }] 
  });
  
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  // Check if user is active
  if (user.status !== 'active') {
    throw new ApiError(403, 'Your account is not active. Please check your email to complete registration or contact support.');
  }

  // Verify password
  const match = await bcrypt.compare(password, user.password);
  if (!match) {
    throw new ApiError(401, 'Invalid email or password');
  }

  return user;
}

async function forgotPassword({ email }) {
  const user = await User.findOne({ where: { email, deleted: false } });
  if (!user) {
    // For privacy, respond success even if user not found
    return { resetToken: null, userFound: false };
  }
  const resetToken = signResetToken(user.id);
  return { resetToken, userFound: true };
}

async function resetPassword({ token, new_password }) {
  try {
    const decoded = verifyResetToken(token);
    const userId = decoded.sub;
    const user = await User.findOne({ where: { id: userId, deleted: false } });
    if (!user) throw new ApiError(400, 'Invalid reset token');

    const hash = await bcrypt.hash(new_password, 10);
    await user.update({ password: hash, updated_at: new Date() });
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new ApiError(400, 'Reset token expired');
    }
    throw new ApiError(400, 'Invalid reset token');
  }
}

async function signup({ firstName, lastName, email, password, profileImage }) {
  // Check if user already exists
  const existingUser = await User.findOne({ where: { email, deleted: false } });
  if (existingUser) {
    throw new ApiError(409, 'Email already registered');
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  // Find default role (e.g., 'employee')
  const defaultRole = await Role.findOne({ where: { name: 'employee', deleted: false } });
  if (!defaultRole) {
    throw new ApiError(500, 'Default role not found');
  }

  const newUser = await User.create({
    first_name: firstName,
    last_name: lastName,
    email,
    password: hashedPassword,
    profile_image: profileImage, // This will be a path if image is uploaded
    status: 'active',
  });

  await UserRole.create({ user_id: newUser.id, role_id: defaultRole.id });

  return newUser;
}

module.exports = { signin, forgotPassword, resetPassword, signup };

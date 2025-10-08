const jwt = require('jsonwebtoken');
const { User, Role } = require('../database/models');
const ApiError = require('../utils/ApiError');

module.exports = async function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

    if (!token) throw new ApiError(401, 'Unauthorized - No token provided');

    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      if (err.name === 'JsonWebTokenError') {
        return next(new ApiError(401, 'Unauthorized - Invalid token'));
      }
      if (err.name === 'TokenExpiredError') {
        return next(new ApiError(401, 'Token expired'));
      }
      if (err.name === 'JsonWebTokenError') {
        return next(new ApiError(401, 'Invalid token'));
      }
      return next(new ApiError(401, 'Token validation failed'));
    }

    // Load user with roles
    const user = await User.findByPk(payload.sub, {
      include: [{ model: Role, through: { attributes: [] } }],
    });

    if (!user || user.deleted) {
      return next(new ApiError(401, 'Unauthorized - User not found'));
    }

    if (user.status !== 'active') {
      return next(new ApiError(403, 'Account not active. Please complete your registration or contact support.'));
    }

    req.user = {
      id: user.id,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      roles: user.Roles?.map(r => r.name) || []
    };

    next();
  } catch (err) {
    next(err);
  }
};

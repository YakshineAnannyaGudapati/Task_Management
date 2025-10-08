const ApiError = require('../utils/ApiError');

function requireAdmin(req, res, next) {
  const roles = req.user?.roles || [];
  if (!roles.includes('admin')) {
    return next(new ApiError(403, 'Forbidden: Admins only', 'FORBIDDEN'));
  }
  next();
}

function requireRoles(...allowed) {
  return (req, res, next) => {
    const roles = req.user?.roles || [];
    const ok = roles.some(r => allowed.includes(r));
    if (!ok) return next(new ApiError(403, 'Forbidden', 'FORBIDDEN'));
    next();
  };
}

module.exports = { requireAdmin, requireRoles };

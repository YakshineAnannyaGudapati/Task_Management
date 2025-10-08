const jwt = require('jsonwebtoken');

function signAccessToken(user) {
  const payload = { 
    sub: user.id, 
    email: user.email,
    firstName: user.first_name,
    lastName: user.last_name
  };
  const secret = process.env.JWT_SECRET || 'changeme';
  const expiresIn = process.env.JWT_EXPIRES_IN || '24h';  // Set to 24 hours by default
  return jwt.sign(payload, secret, { expiresIn });
}

function signResetToken(userId) {
  const payload = { sub: userId, typ: 'pwd_reset' };
  const secret = process.env.JWT_RESET_SECRET || 'changeme_reset';
  const expiresIn = process.env.JWT_RESET_EXPIRES_IN || '15m';
  return jwt.sign(payload, secret, { expiresIn });
}

function verifyResetToken(token) {
  const secret = process.env.JWT_RESET_SECRET || 'changeme_reset';
  const decoded = jwt.verify(token, secret);
  if (decoded?.typ !== 'pwd_reset') {
    const err = new Error('Invalid reset token');
    err.name = 'JsonWebTokenError';
    throw err;
  }
  return decoded;
}

function signSignupToken(userId) {
  const secret = process.env.JWT_SIGNUP_SECRET || 'changeme_signup';
  const expiresIn = process.env.JWT_SIGNUP_EXPIRES_IN || '36h';
  const payload = { sub: userId };
  return jwt.sign(payload, secret, { expiresIn });
}

function verifySignupToken(token) {
  const secret = process.env.JWT_SIGNUP_SECRET || 'changeme_signup';
  return jwt.verify(token, secret);
}

module.exports = { signAccessToken, signResetToken, verifyResetToken, signSignupToken, verifySignupToken };

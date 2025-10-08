const nodemailer = require('nodemailer');
const config = require('../../config');
const { signSignupToken } = require('../../modules/auth/auth.util');

// Existing function
async function sendSignupEmail(user) {
  const signupToken = signSignupToken(user.id);
  const signupLink = `${config.frontendUrl}/signup?token=${signupToken}`;
  if (!config.email.user || !config.email.pass) {
    console.warn('Signup link for manual sharing:', signupLink);
    return;
  }
  try {
    const transporter = nodemailer.createTransport({
      service: config.email.service,
      auth: { user: config.email.user, pass: config.email.pass },
    });
    await transporter.sendMail({
      from: config.email.user,
      to: user.email,
      subject: 'Complete Your Account Setup',
      html: `<a href="${signupLink}">Complete Registration</a>`,
    });
    console.log(`Signup email sent to: ${user.email}`);
  } catch (err) {
    console.error('Error sending signup email:', err.message);
    console.log(`Backup link: ${signupLink}`);
  }
}

// ===== New Function =====
async function sendResetPasswordEmail(user, token) {
  const resetLink = `${config.frontendUrl}/reset-password?token=${token}`;
  if (!config.email.user || !config.email.pass) {
    console.warn('Reset link for manual sharing:', resetLink);
    return;
  }
  try {
    const transporter = nodemailer.createTransport({
      service: config.email.service,
      auth: { user: config.email.user, pass: config.email.pass },
    });
    await transporter.sendMail({
      from: config.email.user,
      to: user.email,
      subject: 'Reset Your Password',
      html: `<a href="${resetLink}">Reset Password</a>`,
    });
    console.log(`Reset password email sent to: ${user.email}`);
  } catch (err) {
    console.error('Error sending reset email:', err.message);
    console.log(`Backup reset link: ${resetLink}`);
  }
}

module.exports = { sendSignupEmail, sendResetPasswordEmail };

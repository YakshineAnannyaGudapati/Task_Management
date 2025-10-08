const express = require('express');
const router = express.Router();
const authController = require('./auth.controller');
const auth = require('../../middleware/auth.middleware');

// ===== Admin-invite signup only =====
// Validate signup token and get user data
router.get('/signup/:token', authController.validateSignupToken);
// User completes signup using token from admin email
router.post('/signup/:token', authController.completeSignup);

router.post('/signin', authController.signin);
router.post('/signout', auth, authController.signout);
router.get('/me', auth, authController.me);
router.post('/forgot-password', authController.forgotPassword);
router.post('/reset-password', authController.resetPassword);
router.get('/reset-password', authController.verifyResetToken);

module.exports = router;

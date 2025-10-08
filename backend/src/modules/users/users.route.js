const express = require('express');
const router = express.Router();
const auth = require('../../middleware/auth.middleware');
const { requireAdmin, requireRoles } = require('../../middleware/rbac.middleware');
const usersController = require('./users.controller');
const validate = require('../../middleware/validate.middleware');
const schema = require('./users.validation');

// Admin-only endpoints
router.post('/', auth, requireAdmin, validate(schema.create), usersController.createUser);
router.get('/', auth, requireRoles('admin', 'manager', 'scrum_master'), validate(schema.list), usersController.listUsers);
router.get('/search', auth, requireAdmin, usersController.search);
router.get('/:id', auth, requireRoles('admin', 'manager', 'scrum_master'), validate(schema.getById), usersController.getUser);
router.put('/:id', auth, requireAdmin, validate(schema.update), usersController.updateUser);
router.delete('/:id', auth, requireAdmin, validate(schema.remove), usersController.deleteUser);
// Resend signup email if expired
router.post('/:id/resend-signup', auth, requireAdmin, usersController.resendSignupEmail);

module.exports = router;

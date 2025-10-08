const express = require('express');
const router = express.Router();
const auth = require('../../middleware/auth.middleware');
const { requireRoles } = require('../../middleware/rbac.middleware');
const validate = require('../../middleware/validate.middleware');
const schema = require('./projects.validation');
const controller = require('./projects.controller');

// Access: Admin or Manager for mutations
router.post('/', auth, requireRoles('admin', 'manager'), validate(schema.create), controller.create);
router.get('/', auth, validate(schema.list), controller.list);
router.get('/search', auth, validate(schema.search), controller.search);
router.get('/:id', auth, validate(schema.getById), controller.getById);
router.put('/:id', auth, requireRoles('admin', 'manager'), validate(schema.update), controller.update);
router.delete('/:id', auth, requireRoles('admin', 'manager'), validate(schema.remove), controller.remove);

// Team management
router.get('/:id/team', auth, validate(schema.teamGet), controller.getTeam);
router.post('/:id/team', auth, requireRoles('admin', 'manager', 'scrum_master'), validate(schema.teamAdd), controller.addTeamMember);
router.delete('/:id/team/:userId', auth, requireRoles('admin', 'manager'), validate(schema.teamRemove), controller.removeTeamMember);
router.put('/:id/team/:userId', auth, requireRoles('admin', 'manager'), validate(schema.teamUpdate), controller.updateTeamMember);

module.exports = router;

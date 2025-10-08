const express = require('express');
const router = express.Router();
const auth = require('../../middleware/auth.middleware');
const { requireRoles } = require('../../middleware/rbac.middleware');
const controller = require('./sprints.controller');

router.post('/', auth, requireRoles('admin', 'scrum_master'), controller.create);
router.get('/', auth, controller.list);
router.get('/search', auth, controller.search);
router.get('/:id', auth, controller.getById);
router.put('/:id', auth, requireRoles('admin', 'manager', 'scrum_master'), controller.update);
router.delete('/:id', auth, requireRoles('admin', 'manager', 'scrum_master'), controller.remove);

module.exports = router;

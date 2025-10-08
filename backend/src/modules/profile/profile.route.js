const express = require('express');
const router = express.Router();
const auth = require('../../middleware/auth.middleware');
const controller = require('./profile.controller');

router.get('/', auth, controller.get);
router.put('/', auth, controller.update);

module.exports = router;

const express = require('express');
const router = express.Router();
const path = require('path');

router.get('/profiles/:filename', (req, res) => {
  const { filename } = req.params;
  const imagePath = path.join(__dirname, '../../../public/images/profiles', filename);
  res.sendFile(imagePath);
});

module.exports = router;

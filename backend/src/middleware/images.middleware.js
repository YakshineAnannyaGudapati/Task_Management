const express = require('express');
const path = require('path');
const fs = require('fs');

const serveImages = (req, res, next) => {
  const now = new Date().toISOString();
  // Only handle requests that start with /images/profiles
  if (!req.path.startsWith('/images/profiles/')) {
    return next();
  }

  console.log(`[${now}] serveImages request: path=${req.path}, url=${req.url}, referer=${req.get('referer') || ''}`);

  // Normalize filename and prevent directory traversal
  const filename = path.basename(req.path);
  const imagePath = path.join(__dirname, '../../public/images/profiles', filename);

  // Check if file exists
  if (!fs.existsSync(imagePath)) {
    console.warn(`[${now}] Image not found: ${imagePath}`);
    // respond with 404 and short-circuit to avoid client retry storms
    res.set('Cache-Control', 'public, max-age=60');
    return res.status(404).send('Image not found');
  }

  // Set correct content type based on file extension
  const ext = path.extname(filename).toLowerCase();
  const contentType = {
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif'
  }[ext] || 'application/octet-stream';

  res.set('Content-Type', contentType);
  // Add caching headers to reduce repeated requests
  res.set('Cache-Control', 'public, max-age=86400');

  console.log(`[${now}] Serving image: ${imagePath}`);
  res.sendFile(imagePath, (err) => {
    if (err) {
      console.error(`[${now}] Error sending file ${imagePath}:`, err && err.message);
      // Avoid infinite loops; send 500
      if (!res.headersSent) res.status(500).end();
    }
  });
};

module.exports = {
  serveImages
};

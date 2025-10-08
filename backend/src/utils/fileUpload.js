const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const saveBase64Image = (base64String, uploadDir = 'public/uploads') => {
  if (!base64String || !base64String.startsWith('data:image/')) {
    return null;
  }

  const matches = base64String.match(/^data:image\/([a-zA-Z]+);base64,(.+)$/);
  if (!matches || matches.length !== 3) {
    return null;
  }

  const imageType = matches[1];
  const imageBuffer = Buffer.from(matches[2], 'base64');
  const filename = `${uuidv4()}.${imageType}`;
  const uploadPath = path.join(__dirname, `../../${uploadDir}`);

  if (!fs.existsSync(uploadPath)) {
    fs.mkdirSync(uploadPath, { recursive: true });
  }

  const filePath = path.join(uploadPath, filename);
  fs.writeFileSync(filePath, imageBuffer);

  return `/${uploadDir}/${filename}`;
};

module.exports = {
  saveBase64Image,
};

const path = require("path");
const multer = require("multer");
const { UPLOAD_DIR, ensureDirectories } = require("../config/storage");

ensureDirectories();

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || ".jpg";
    const safeName = `parit_${Date.now()}_${Math.floor(Math.random() * 1000)}${ext}`;
    cb(null, safeName);
  }
});

const uploadFoto = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 } // Maksimal 5 MB
});

module.exports = uploadFoto;

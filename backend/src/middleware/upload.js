const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');

const os = require('os');

// Di Vercel hanya /tmp yang boleh ditulis (dan sifatnya sementara)
const dir = process.env.VERCEL
  ? os.tmpdir()
  : path.join(__dirname, '..', '..', 'uploads');
fs.mkdirSync(dir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, dir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
  },
});

const ALLOWED = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.pdf'];

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // maks 5 MB
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ALLOWED.includes(ext)) return cb(null, true);
    cb(new Error('Tipe file tidak diizinkan. Gunakan JPG, PNG, GIF, WEBP, atau PDF.'));
  },
});

module.exports = upload;

const jwt = require('jsonwebtoken');
const { HttpError } = require('../utils/helpers');

const SECRET = process.env.JWT_SECRET || 'dev-secret-ganti-di-env';

function signToken(payload) {
  return jwt.sign(payload, SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
}

// Wajib login: membaca header  Authorization: Bearer <token>
function verifyToken(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next(new HttpError(401, 'Token tidak ditemukan. Silakan login.'));
  try {
    const d = jwt.verify(token, SECRET);
    req.user = { id: d.id, role: d.role, pekerjaId: d.pekerjaId || null, username: d.username };
    next();
  } catch (e) {
    next(new HttpError(401, 'Token tidak valid atau sudah kedaluwarsa. Silakan login ulang.'));
  }
}

// Khusus admin
function adminOnly(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return next(new HttpError(403, 'Akses ditolak. Hanya admin yang boleh melakukan ini.'));
  }
  next();
}

module.exports = { signToken, verifyToken, adminOnly };

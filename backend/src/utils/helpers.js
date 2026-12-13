const fs = require('fs');
const path = require('path');

const BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

// Contoh hasil: "Desember 2026"  (format yang dipakai kolom `periode` di frontend)
function periodeSekarang(date = new Date()) {
  // pakai zona waktu Jakarta supaya pergantian bulan sesuai WIB
  const wib = new Date(date.toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }));
  return `${BULAN[wib.getMonth()]} ${wib.getFullYear()}`;
}

// Bungkus handler async supaya error otomatis diteruskan ke error middleware
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Error dengan status HTTP
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// String kosong -> null, angka string -> number
const toNull = (v) => (v === undefined || v === null || v === '' ? null : v);
const num = (v, fallback = 0) => {
  if (v === undefined || v === null || v === '') return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

// Path file upload (yang tersimpan di DB) -> '/uploads/namafile.jpg'
const filePath = (file) => (file ? `/uploads/${file.filename}` : null);

// Hapus file upload lama (best effort, tidak melempar error)
function removeFile(publicPath) {
  if (!publicPath || !publicPath.startsWith('/uploads/')) return;
  const full = path.join(__dirname, '..', '..', publicPath);
  fs.unlink(full, () => {});
}

module.exports = {
  periodeSekarang, wrap, HttpError, toNull, num, filePath, removeFile, BULAN,
};

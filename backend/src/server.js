// =====================================================================
//  SERVER UTAMA  -  Express + PostgreSQL
//  Jalankan:  npm start   (atau  npm run dev  untuk auto-restart)
// =====================================================================
require('dotenv').config({ quiet: true });
const express = require('express');
const cors = require('cors');
const path = require('path');
const multer = require('multer');
const { query } = require('./db');

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);

// ---------- CORS ----------
const origins = (process.env.CORS_ORIGINS ||
  'http://localhost:8100,http://localhost:4200,http://localhost,capacitor://localhost,ionic://localhost')
  .split(',').map((s) => s.trim()).filter(Boolean);

app.use(cors({
  origin: (origin, cb) => {
    // request tanpa Origin (Postman, curl, server-to-server) selalu boleh
    if (!origin || origins.includes('*') || origins.includes(origin)) return cb(null, true);
    return cb(new Error(`Origin ${origin} tidak diizinkan oleh CORS. Tambahkan ke CORS_ORIGINS di file .env`));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// File upload (gambar berita, bukti transfer, dll) bisa diakses di  http://localhost:3000/uploads/xxx.jpg
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// ---------- Cek koneksi (dipakai halaman login frontend) ----------
app.get('/api/test', async (req, res) => {
  try {
    const r = await query('SELECT NOW() AS waktu, current_database() AS database');
    res.json({ status: 'success', message: 'Backend & PostgreSQL terhubung', ...r.rows[0] });
  } catch (err) {
    res.status(500).json({ status: 'error', message: 'Backend jalan, tetapi gagal terhubung ke PostgreSQL: ' + err.message });
  }
});

// ---------- Routes ----------
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/pekerja', require('./routes/pekerja'));
app.use('/api/kehadiran', require('./routes/kehadiran'));
app.use('/api/pembayaran', require('./routes/pembayaran'));
app.use('/api/berita', require('./routes/berita'));
app.use('/api/kategori', require('./routes/kategori'));
app.use('/api/notifikasi', require('./routes/notifikasi'));
app.use('/api/lahan', require('./routes/lahan'));
app.use('/api/tanaman', require('./routes/tanaman'));
app.use('/api/panen', require('./routes/panen'));
app.use('/api/konsumen', require('./routes/konsumen'));
app.use('/api/dashboard', require('./routes/dashboard'));

// ---------- 404 ----------
app.use((req, res) => {
  res.status(404).json({ status: 'error', message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.` });
});

// ---------- Error handler ----------
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message || 'Terjadi kesalahan pada server.';

  if (err instanceof multer.MulterError) {
    status = 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'Ukuran file maksimal 5 MB.' : `Upload gagal: ${err.message}`;
  } else if (err.code === '23505') {            // unique_violation
    status = 409; message = 'Data sudah ada (duplikat). Periksa username/email/data yang sama.';
  } else if (err.code === '23503') {            // foreign_key_violation
    status = 400; message = 'Data terkait tidak ditemukan atau masih dipakai data lain.';
  } else if (err.code === '22P02' || err.code === '22007' || err.code === '23514' || err.code === '23502') {
    status = 400; message = 'Format data tidak valid: ' + (err.detail || err.message);
  } else if (/CORS/.test(message)) {
    status = 403;
  }

  if (status >= 500) console.error('❌', req.method, req.originalUrl, '\n', err);
  res.status(status).json({ status: 'error', message });
});

// ---------- Start ----------
// Di Vercel, server TIDAK boleh listen sendiri. Vercel yang memanggil `app`.
if (!process.env.VERCEL) {
  app.listen(PORT, async () => {
    console.log(`\n🚀 Server berjalan di http://localhost:${PORT}`);
    if (!process.env.JWT_SECRET) console.warn('⚠️  JWT_SECRET belum diisi di .env — pakai secret bawaan (TIDAK AMAN untuk production).');
    try {
      const r = await query('SELECT current_database() AS db');
      console.log(`✅ Terhubung ke PostgreSQL (database: ${r.rows[0].db})`);
    } catch (err) {
      console.error('❌ Gagal terhubung ke PostgreSQL:', err.message);
    }
  });
}

// Wajib: Vercel mengimpor `app` ini sebagai handler
module.exports = app;

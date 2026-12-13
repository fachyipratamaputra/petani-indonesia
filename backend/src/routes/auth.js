const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { query, withTransaction } = require('../db');
const { signToken, verifyToken } = require('../middleware/auth');
const { wrap, HttpError } = require('../utils/helpers');

// Ambil data user + pekerja (dipakai saat login & /auth/me)
const USER_SQL = `
  SELECT u.id, u.nama, u.username, u.email, u.password, u.role, u.foto,
         u.no_telepon, u.alamat, u.created_at,
         pk.id AS "pekerjaId", pk.posisi, pk.status AS status_pekerja, pk.kegiatan,
         l.nama AS lahan,
         (SELECT t.nama FROM tanaman t WHERE t.lahan_id = pk.lahan_id ORDER BY t.id LIMIT 1) AS tanaman
  FROM users u
  LEFT JOIN pekerja pk ON pk.user_id = u.id
  LEFT JOIN lahan l    ON l.id = pk.lahan_id
`;

function publicUser(row) {
  const { password, ...rest } = row;
  return rest;
}

// ---------------------------------------------------------------------
// GET /api/auth/check-username?username=budi
// ---------------------------------------------------------------------
router.get('/check-username', wrap(async (req, res) => {
  const username = String(req.query.username || '').trim().toLowerCase();
  if (!username) throw new HttpError(400, 'Username wajib diisi.');

  const { rows } = await query('SELECT 1 FROM users WHERE LOWER(username) = $1', [username]);
  const available = rows.length === 0;

  let suggestions = [];
  if (!available) {
    const candidates = [1, 2, 3, 12, 99, 123].map((n) => `${username}${n}`);
    const taken = await query('SELECT LOWER(username) AS u FROM users WHERE LOWER(username) = ANY($1)', [candidates]);
    const takenSet = new Set(taken.rows.map((r) => r.u));
    suggestions = candidates.filter((c) => !takenSet.has(c)).slice(0, 3);
  }
  res.json({ status: 'success', data: { available, suggestions } });
}));

// ---------------------------------------------------------------------
// POST /api/auth/register   { nama, username, email, password }
// ---------------------------------------------------------------------
router.post('/register', wrap(async (req, res) => {
  const { nama, username, email, password } = req.body;
  if (!nama || !username || !email || !password) {
    throw new HttpError(400, 'Nama, username, email, dan password wajib diisi.');
  }
  if (String(password).length < 6) throw new HttpError(400, 'Password minimal 6 karakter.');

  const dup = await query(
    'SELECT 1 FROM users WHERE LOWER(username) = LOWER($1) OR LOWER(email) = LOWER($2)',
    [username, email]
  );
  if (dup.rows.length) throw new HttpError(409, 'Username atau email sudah terdaftar.');

  const hash = await bcrypt.hash(password, 10);

  const user = await withTransaction(async (client) => {
    const u = await client.query(
      `INSERT INTO users (nama, username, email, password, role)
       VALUES ($1, $2, $3, $4, 'user') RETURNING id, nama, username, email, role`,
      [nama.trim(), username.trim(), email.trim(), hash]
    );
    // Setiap akun user otomatis punya data pekerja agar bisa absen, lihat gaji, dll.
    await client.query(`INSERT INTO pekerja (user_id, posisi) VALUES ($1, 'Petani')`, [u.rows[0].id]);
    return u.rows[0];
  });

  res.status(201).json({ status: 'success', message: 'Registrasi berhasil.', data: user });
}));

// ---------------------------------------------------------------------
// POST /api/auth/login   { username, password }   (username boleh diisi email)
// ---------------------------------------------------------------------
router.post('/login', wrap(async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) throw new HttpError(400, 'Username dan password wajib diisi.');

  const { rows } = await query(
    `${USER_SQL} WHERE LOWER(u.username) = LOWER($1) OR LOWER(u.email) = LOWER($1)`,
    [username.trim()]
  );
  const row = rows[0];
  // Pesan sengaja sama agar tidak membocorkan username mana yang terdaftar
  if (!row || !(await bcrypt.compare(password, row.password))) {
    throw new HttpError(401, 'Username atau password salah.');
  }
  if (row.role !== 'admin' && row.status_pekerja === 'nonaktif') {
    throw new HttpError(403, 'Akun Anda dinonaktifkan. Hubungi admin.');
  }

  const token = signToken({
    id: row.id, role: row.role, username: row.username, pekerjaId: row.pekerjaId,
  });

  res.json({ status: 'success', message: 'Login berhasil.', token, user: publicUser(row) });
}));

// ---------------------------------------------------------------------
// GET /api/auth/me   -> data user yang sedang login
// ---------------------------------------------------------------------
router.get('/me', verifyToken, wrap(async (req, res) => {
  const { rows } = await query(`${USER_SQL} WHERE u.id = $1`, [req.user.id]);
  if (!rows[0]) throw new HttpError(404, 'User tidak ditemukan.');
  res.json({ status: 'success', data: publicUser(rows[0]) });
}));

// ---------------------------------------------------------------------
// POST /api/auth/logout  (JWT bersifat stateless; token dihapus di sisi klien)
// ---------------------------------------------------------------------
router.post('/logout', verifyToken, (req, res) => {
  res.json({ status: 'success', message: 'Logout berhasil.' });
});

module.exports = router;

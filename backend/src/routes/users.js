const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { query } = require('../db');
const { verifyToken, adminOnly } = require('../middleware/auth');
const { wrap, HttpError, toNull } = require('../utils/helpers');

router.use(verifyToken);

const COLS = 'id, nama, username, email, role, foto, no_telepon, alamat, created_at';

router.get('/', adminOnly, wrap(async (req, res) => {
  const { rows } = await query(`SELECT ${COLS} FROM users ORDER BY id`);
  res.json({ status: 'success', data: rows });
}));

router.get('/:id', wrap(async (req, res) => {
  const id = Number(req.params.id);
  if (req.user.role !== 'admin' && req.user.id !== id) throw new HttpError(403, 'Akses ditolak.');
  const { rows } = await query(`SELECT ${COLS} FROM users WHERE id = $1`, [id]);
  if (!rows[0]) throw new HttpError(404, 'User tidak ditemukan.');
  res.json({ status: 'success', data: rows[0] });
}));

router.post('/', adminOnly, wrap(async (req, res) => {
  const { nama, username, email, password, role, no_telepon, alamat } = req.body;
  if (!nama || !username || !email || !password) {
    throw new HttpError(400, 'Nama, username, email, dan password wajib diisi.');
  }
  if (String(password).length < 6) throw new HttpError(400, 'Password minimal 6 karakter.');
  const hash = await bcrypt.hash(password, 10);
  const { rows } = await query(
    `INSERT INTO users (nama, username, email, password, role, no_telepon, alamat)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING ${COLS}`,
    [nama, username, email, hash, role === 'admin' ? 'admin' : 'user', toNull(no_telepon), toNull(alamat)]
  );
  res.status(201).json({ status: 'success', data: rows[0] });
}));

router.put('/:id', wrap(async (req, res) => {
  const id = Number(req.params.id);
  const isAdmin = req.user.role === 'admin';
  if (!isAdmin && req.user.id !== id) throw new HttpError(403, 'Akses ditolak.');

  const { nama, username, email, password, role, foto, no_telepon, alamat } = req.body;
  const sets = [];
  const vals = [];
  const add = (col, val) => { vals.push(val); sets.push(`${col} = $${vals.length}`); };

  if (nama !== undefined) add('nama', nama);
  if (username !== undefined) add('username', username);
  if (email !== undefined) add('email', email);
  if (foto !== undefined) add('foto', toNull(foto));
  if (no_telepon !== undefined) add('no_telepon', toNull(no_telepon));
  if (alamat !== undefined) add('alamat', toNull(alamat));
  if (isAdmin && role !== undefined) add('role', role === 'admin' ? 'admin' : 'user');
  if (password) {
    if (String(password).length < 6) throw new HttpError(400, 'Password minimal 6 karakter.');
    add('password', await bcrypt.hash(password, 10));
  }
  if (!sets.length) throw new HttpError(400, 'Tidak ada data yang diubah.');

  vals.push(id);
  const { rows } = await query(
    `UPDATE users SET ${sets.join(', ')} WHERE id = $${vals.length} RETURNING ${COLS}`, vals
  );
  if (!rows[0]) throw new HttpError(404, 'User tidak ditemukan.');
  res.json({ status: 'success', data: rows[0] });
}));

router.delete('/:id', adminOnly, wrap(async (req, res) => {
  const id = Number(req.params.id);
  if (id === req.user.id) throw new HttpError(400, 'Anda tidak bisa menghapus akun sendiri.');
  const r = await query('DELETE FROM users WHERE id = $1', [id]);
  if (!r.rowCount) throw new HttpError(404, 'User tidak ditemukan.');
  res.json({ status: 'success', message: 'User dihapus.' });
}));

module.exports = router;

const router = require('express').Router();
const { query } = require('../db');
const { verifyToken, adminOnly } = require('../middleware/auth');
const { wrap, HttpError, toNull } = require('../utils/helpers');

router.use(verifyToken);

router.get('/', wrap(async (req, res) => {
  const { rows } = await query('SELECT id, nama, icon, created_at FROM kategori ORDER BY nama');
  res.json({ status: 'success', data: rows });
}));

router.post('/', adminOnly, wrap(async (req, res) => {
  const nama = String(req.body.nama || '').trim();
  if (!nama) throw new HttpError(400, 'Nama kategori wajib diisi.');
  const { rows } = await query(
    'INSERT INTO kategori (nama, icon) VALUES ($1, $2) RETURNING id, nama, icon, created_at',
    [nama, toNull(req.body.icon)]
  );
  res.status(201).json({ status: 'success', message: 'Kategori ditambahkan.', data: rows[0] });
}));

router.put('/:id', adminOnly, wrap(async (req, res) => {
  const nama = String(req.body.nama || '').trim();
  if (!nama) throw new HttpError(400, 'Nama kategori wajib diisi.');
  const { rows } = await query(
    'UPDATE kategori SET nama = $1, icon = $2 WHERE id = $3 RETURNING id, nama, icon, created_at',
    [nama, toNull(req.body.icon), Number(req.params.id)]
  );
  if (!rows[0]) throw new HttpError(404, 'Kategori tidak ditemukan.');
  res.json({ status: 'success', message: 'Kategori diupdate.', data: rows[0] });
}));

router.delete('/:id', adminOnly, wrap(async (req, res) => {
  const r = await query('DELETE FROM kategori WHERE id = $1', [Number(req.params.id)]);
  if (!r.rowCount) throw new HttpError(404, 'Kategori tidak ditemukan.');
  res.json({ status: 'success', message: 'Kategori dihapus.' });
}));

module.exports = router;

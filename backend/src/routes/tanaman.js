const router = require('express').Router();
const { query } = require('../db');
const { verifyToken, adminOnly } = require('../middleware/auth');
const { wrap, HttpError, toNull, num } = require('../utils/helpers');

router.use(verifyToken);

const SELECT = `
  SELECT t.id, t.nama, t.varietas, t.lahan_id, l.nama AS lahan_nama, t.luas,
         t.progress, t.status, t.warna, t.lama_panen, t.created_at
  FROM tanaman t
  LEFT JOIN lahan l ON l.id = t.lahan_id
`;

function fields(b) {
  return {
    nama: b.nama,
    varietas: toNull(b.varietas),
    lahan_id: toNull(b.lahan_id) === null ? null : Number(b.lahan_id),
    luas: num(b.luas),
    progress: Math.min(Math.max(num(b.progress), 0), 100),
    status: b.status || 'aktif',
    warna: b.warna || '#2e7d32',
    lama_panen: toNull(b.lama_panen) === null ? null : num(b.lama_panen),
  };
}

router.get('/', wrap(async (req, res) => {
  const { rows } = await query(`${SELECT} ORDER BY t.id DESC`);
  res.json({ status: 'success', data: rows });
}));

router.get('/lahan/:lahan_id', wrap(async (req, res) => {
  const { rows } = await query(`${SELECT} WHERE t.lahan_id = $1 ORDER BY t.id`, [Number(req.params.lahan_id)]);
  res.json({ status: 'success', data: rows });
}));

router.get('/:id', wrap(async (req, res) => {
  const { rows } = await query(`${SELECT} WHERE t.id = $1`, [Number(req.params.id)]);
  if (!rows[0]) throw new HttpError(404, 'Tanaman tidak ditemukan.');
  res.json({ status: 'success', data: rows[0] });
}));

router.post('/', adminOnly, wrap(async (req, res) => {
  const f = fields(req.body);
  if (!f.nama) throw new HttpError(400, 'Nama tanaman wajib diisi.');
  const { rows } = await query(
    `INSERT INTO tanaman (nama, varietas, lahan_id, luas, progress, status, warna, lama_panen)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
    [f.nama, f.varietas, f.lahan_id, f.luas, f.progress, f.status, f.warna, f.lama_panen]
  );
  const r = await query(`${SELECT} WHERE t.id = $1`, [rows[0].id]);
  res.status(201).json({ status: 'success', message: 'Tanaman ditambahkan.', data: r.rows[0] });
}));

router.put('/:id', adminOnly, wrap(async (req, res) => {
  const f = fields(req.body);
  if (!f.nama) throw new HttpError(400, 'Nama tanaman wajib diisi.');
  const r = await query(
    `UPDATE tanaman SET nama=$1, varietas=$2, lahan_id=$3, luas=$4, progress=$5, status=$6, warna=$7,
            lama_panen = COALESCE($8, lama_panen)
     WHERE id=$9`,
    [f.nama, f.varietas, f.lahan_id, f.luas, f.progress, f.status, f.warna, f.lama_panen, Number(req.params.id)]
  );
  if (!r.rowCount) throw new HttpError(404, 'Tanaman tidak ditemukan.');
  const out = await query(`${SELECT} WHERE t.id = $1`, [Number(req.params.id)]);
  res.json({ status: 'success', message: 'Tanaman diupdate.', data: out.rows[0] });
}));

router.delete('/:id', adminOnly, wrap(async (req, res) => {
  const r = await query('DELETE FROM tanaman WHERE id = $1', [Number(req.params.id)]);
  if (!r.rowCount) throw new HttpError(404, 'Tanaman tidak ditemukan.');
  res.json({ status: 'success', message: 'Tanaman dihapus.' });
}));

module.exports = router;

const router = require('express').Router();
const { query } = require('../db');
const { verifyToken, adminOnly } = require('../middleware/auth');
const { wrap, HttpError, toNull, num } = require('../utils/helpers');

router.use(verifyToken);

const SELECT = `
  SELECT p.id, p.id_tanaman, t.nama AS nama_tanaman, p.id_lahan, l.nama AS nama_lahan,
         p.tanggal_panen, p.jumlah_panen, p.satuan, p.kualitas, p.keterangan, p.created_at
  FROM panen p
  LEFT JOIN tanaman t ON t.id = p.id_tanaman
  LEFT JOIN lahan l   ON l.id = p.id_lahan
`;

// GET /api/panen?status=berhasil&id_tanaman=3     (status = kualitas panen)
router.get('/', wrap(async (req, res) => {
  const vals = []; const where = [];
  if (req.query.status && req.query.status !== 'semua') { vals.push(req.query.status); where.push(`p.kualitas = $${vals.length}`); }
  if (req.query.id_tanaman && req.query.id_tanaman !== 'semua') { vals.push(Number(req.query.id_tanaman)); where.push(`p.id_tanaman = $${vals.length}`); }
  const { rows } = await query(
    `${SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY p.tanggal_panen DESC, p.id DESC`, vals
  );
  res.json({ status: 'success', data: rows });
}));

router.get('/:id', wrap(async (req, res) => {
  const { rows } = await query(`${SELECT} WHERE p.id = $1`, [Number(req.params.id)]);
  if (!rows[0]) throw new HttpError(404, 'Data panen tidak ditemukan.');
  res.json({ status: 'success', data: rows[0] });
}));

async function normalize(b) {
  if (!b.id_tanaman) throw new HttpError(400, 'Tanaman wajib dipilih.');
  if (!b.tanggal_panen) throw new HttpError(400, 'Tanggal panen wajib diisi.');
  if (b.jumlah_panen === undefined || b.jumlah_panen === '' || Number(b.jumlah_panen) < 0) {
    throw new HttpError(400, 'Jumlah panen tidak valid.');
  }
  let idLahan = toNull(b.id_lahan) === null ? null : Number(b.id_lahan);
  if (!idLahan) {
    // kalau lahan tidak dipilih, ikuti lahan milik tanaman tersebut
    const t = await query('SELECT lahan_id FROM tanaman WHERE id = $1', [Number(b.id_tanaman)]);
    idLahan = t.rows[0] ? t.rows[0].lahan_id : null;
  }
  return {
    id_tanaman: Number(b.id_tanaman),
    id_lahan: idLahan,
    tanggal_panen: b.tanggal_panen,
    jumlah_panen: num(b.jumlah_panen),
    satuan: b.satuan || 'Kg',
    kualitas: ['berhasil', 'proses', 'gagal'].includes(b.kualitas) ? b.kualitas : 'berhasil',
    keterangan: toNull(b.keterangan),
  };
}

router.post('/', adminOnly, wrap(async (req, res) => {
  const f = await normalize(req.body);
  const { rows } = await query(
    `INSERT INTO panen (id_tanaman, id_lahan, tanggal_panen, jumlah_panen, satuan, kualitas, keterangan)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
    [f.id_tanaman, f.id_lahan, f.tanggal_panen, f.jumlah_panen, f.satuan, f.kualitas, f.keterangan]
  );
  const r = await query(`${SELECT} WHERE p.id = $1`, [rows[0].id]);
  res.status(201).json({ status: 'success', message: 'Data panen ditambahkan.', data: r.rows[0] });
}));

router.put('/:id', adminOnly, wrap(async (req, res) => {
  const f = await normalize(req.body);
  const r = await query(
    `UPDATE panen SET id_tanaman=$1, id_lahan=$2, tanggal_panen=$3, jumlah_panen=$4,
            satuan=$5, kualitas=$6, keterangan=$7 WHERE id=$8`,
    [f.id_tanaman, f.id_lahan, f.tanggal_panen, f.jumlah_panen, f.satuan, f.kualitas, f.keterangan, Number(req.params.id)]
  );
  if (!r.rowCount) throw new HttpError(404, 'Data panen tidak ditemukan.');
  const out = await query(`${SELECT} WHERE p.id = $1`, [Number(req.params.id)]);
  res.json({ status: 'success', message: 'Data panen diupdate.', data: out.rows[0] });
}));

router.delete('/:id', adminOnly, wrap(async (req, res) => {
  const r = await query('DELETE FROM panen WHERE id = $1', [Number(req.params.id)]);
  if (!r.rowCount) throw new HttpError(404, 'Data panen tidak ditemukan.');
  res.json({ status: 'success', message: 'Data panen dihapus.' });
}));

module.exports = router;

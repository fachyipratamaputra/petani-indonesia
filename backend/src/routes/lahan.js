const router = require('express').Router();
const { query } = require('../db');
const { verifyToken, adminOnly } = require('../middleware/auth');
const { wrap, HttpError, toNull, num } = require('../utils/helpers');

router.use(verifyToken);

// `tanaman` = teks gabungan nama tanaman (dipakai halaman user),
// `tanaman_list` = array objek (untuk halaman admin)
const SELECT = `
  SELECT l.id, l.nama, l.luas, l.lokasi, l.tanggal_buka, l.tanggal_tanam,
         l.progress, l.status, l.warna, l.warna2, l.gambar, l.created_at,
         COALESCE((SELECT string_agg(t.nama, ', ' ORDER BY t.id) FROM tanaman t WHERE t.lahan_id = l.id), '-') AS tanaman,
         COALESCE((SELECT json_agg(json_build_object('nama', t.nama, 'progress', t.progress) ORDER BY t.id)
                   FROM tanaman t WHERE t.lahan_id = l.id), '[]'::json) AS tanaman_list
  FROM lahan l
`;

// Terima nama field snake_case maupun camelCase dari frontend
const pick = (b, snake, camel) => (b[snake] !== undefined ? b[snake] : b[camel]);

function fields(b) {
  return {
    nama: b.nama,
    luas: num(b.luas),
    lokasi: toNull(b.lokasi),
    tanggal_buka: toNull(pick(b, 'tanggal_buka', 'tanggalBuka')),
    tanggal_tanam: toNull(pick(b, 'tanggal_tanam', 'tanggalTanam')),
    progress: Math.min(Math.max(num(b.progress), 0), 100),
    status: b.status || 'aktif',
    warna: b.warna || '#2e7d32',
    warna2: b.warna2 || '#4caf50',
    gambar: toNull(b.gambar),
  };
}

router.get('/', wrap(async (req, res) => {
  const { rows } = await query(`${SELECT} ORDER BY l.nama, l.id`);
  res.json({ status: 'success', data: rows });
}));

// GET /api/lahan/pekerja/:pekerja_id  -> lahan yang ditugaskan ke pekerja
// (user biasa otomatis hanya melihat lahannya sendiri)
router.get('/pekerja/:pekerja_id', wrap(async (req, res) => {
  const pid = req.user.role === 'admin' ? Number(req.params.pekerja_id) : req.user.pekerjaId;
  if (!pid) return res.json({ status: 'success', data: [] });
  const { rows } = await query(
    `${SELECT} WHERE l.id = (SELECT lahan_id FROM pekerja WHERE id = $1) ORDER BY l.id`, [pid]
  );
  res.json({ status: 'success', data: rows });
}));

router.get('/:id', wrap(async (req, res) => {
  const { rows } = await query(`${SELECT} WHERE l.id = $1`, [Number(req.params.id)]);
  if (!rows[0]) throw new HttpError(404, 'Lahan tidak ditemukan.');
  res.json({ status: 'success', data: rows[0] });
}));

router.post('/', adminOnly, wrap(async (req, res) => {
  const f = fields(req.body);
  if (!f.nama) throw new HttpError(400, 'Nama lahan wajib diisi.');
  const { rows } = await query(
    `INSERT INTO lahan (nama, luas, lokasi, tanggal_buka, tanggal_tanam, progress, status, warna, warna2, gambar)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
    [f.nama, f.luas, f.lokasi, f.tanggal_buka, f.tanggal_tanam, f.progress, f.status, f.warna, f.warna2, f.gambar]
  );
  const r = await query(`${SELECT} WHERE l.id = $1`, [rows[0].id]);
  res.status(201).json({ status: 'success', message: 'Lahan ditambahkan.', data: r.rows[0] });
}));

router.put('/:id', adminOnly, wrap(async (req, res) => {
  const f = fields(req.body);
  if (!f.nama) throw new HttpError(400, 'Nama lahan wajib diisi.');
  const r = await query(
    `UPDATE lahan SET nama=$1, luas=$2, lokasi=$3, tanggal_buka=$4, tanggal_tanam=$5,
            progress=$6, status=$7, warna=$8, warna2=$9, gambar=COALESCE($10, gambar)
     WHERE id=$11`,
    [f.nama, f.luas, f.lokasi, f.tanggal_buka, f.tanggal_tanam, f.progress, f.status, f.warna, f.warna2, f.gambar, Number(req.params.id)]
  );
  if (!r.rowCount) throw new HttpError(404, 'Lahan tidak ditemukan.');
  const out = await query(`${SELECT} WHERE l.id = $1`, [Number(req.params.id)]);
  res.json({ status: 'success', message: 'Lahan diupdate.', data: out.rows[0] });
}));

router.delete('/:id', adminOnly, wrap(async (req, res) => {
  const r = await query('DELETE FROM lahan WHERE id = $1', [Number(req.params.id)]);
  if (!r.rowCount) throw new HttpError(404, 'Lahan tidak ditemukan.');
  res.json({ status: 'success', message: 'Lahan dihapus.' });
}));

module.exports = router;

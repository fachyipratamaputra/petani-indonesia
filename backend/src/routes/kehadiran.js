const router = require('express').Router();
const { query } = require('../db');
const { verifyToken, adminOnly } = require('../middleware/auth');
const { wrap, HttpError, toNull } = require('../utils/helpers');

router.use(verifyToken);

const VALID = ['hadir', 'izin', 'sakit', 'alpha', 'alfa', 'tidak'];
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));

const SELECT = `
  SELECT k.id, k.pekerja_id, u.nama, pk.posisi, k.tanggal, k.status, k.alasan,
         k.waktu, k.lahan, k.tanaman, k.kegiatan, k.created_at
  FROM kehadiran k
  JOIN pekerja pk ON pk.id = k.pekerja_id
  JOIN users u    ON u.id = pk.user_id
`;

// GET /api/kehadiran?tanggal=YYYY-MM-DD&pekerja_id=1
// User biasa HANYA bisa melihat kehadirannya sendiri (parameter pekerja_id diabaikan).
router.get('/', wrap(async (req, res) => {
  const where = []; const vals = [];
  if (req.query.tanggal) { vals.push(req.query.tanggal); where.push(`k.tanggal = $${vals.length}`); }

  if (req.user.role !== 'admin') {
    if (!req.user.pekerjaId) return res.json({ status: 'success', data: [] });
    vals.push(req.user.pekerjaId); where.push(`k.pekerja_id = $${vals.length}`);
  } else if (req.query.pekerja_id) {
    vals.push(Number(req.query.pekerja_id)); where.push(`k.pekerja_id = $${vals.length}`);
  }

  const sql = `${SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY k.tanggal DESC, k.id DESC`;
  const { rows } = await query(sql, vals);
  res.json({ status: 'success', data: rows });
}));

// GET /api/kehadiran/stats?tanggal=YYYY-MM-DD   (admin)
router.get('/stats', adminOnly, wrap(async (req, res) => {
  const tanggal = isDate(req.query.tanggal)
    ? req.query.tanggal
    : (await query(`SELECT (NOW() AT TIME ZONE 'Asia/Jakarta')::date::text AS d`)).rows[0].d;

  const total = (await query(`SELECT COUNT(*) AS n FROM pekerja WHERE status = 'aktif'`)).rows[0].n;
  const { rows } = await query(
    `SELECT status, COUNT(*) AS n FROM kehadiran WHERE tanggal = $1 GROUP BY status`, [tanggal]
  );
  const c = Object.fromEntries(rows.map((r) => [r.status, r.n]));
  const alpha = (c.alpha || 0) + (c.alfa || 0) + (c.tidak || 0);
  const hadir = c.hadir || 0; const izin = c.izin || 0; const sakit = c.sakit || 0;

  res.json({
    status: 'success',
    data: { tanggal, total_pekerja: total, hadir, izin, sakit, alpha, belum: Math.max(total - hadir - izin - sakit - alpha, 0) },
  });
}));

// POST /api/kehadiran/absen   -> absen mandiri oleh pekerja
router.post('/absen', wrap(async (req, res) => {
  const b = req.body;
  const pekerjaId = req.user.role === 'admin' ? Number(b.pekerja_id) : req.user.pekerjaId;
  if (!pekerjaId) throw new HttpError(400, 'Data pekerja tidak ditemukan untuk akun ini.');
  if (req.user.role !== 'admin' && b.pekerja_id && Number(b.pekerja_id) !== pekerjaId) {
    throw new HttpError(403, 'Anda hanya bisa mengisi absen untuk diri sendiri.');
  }
  if (!VALID.includes(b.status)) throw new HttpError(400, 'Status absen tidak valid.');
  const tanggal = isDate(b.tanggal) ? b.tanggal : (await query(`SELECT (NOW() AT TIME ZONE 'Asia/Jakarta')::date::text AS d`)).rows[0].d;

  const exist = await query('SELECT 1 FROM kehadiran WHERE pekerja_id = $1 AND tanggal = $2', [pekerjaId, tanggal]);
  if (exist.rows.length) throw new HttpError(409, 'Anda sudah absen hari ini.');

  const { rows } = await query(
    `INSERT INTO kehadiran (pekerja_id, tanggal, status, alasan, waktu, lahan, tanaman, kegiatan)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [pekerjaId, tanggal, b.status, toNull(b.alasan), toNull(b.waktu), toNull(b.lahan), toNull(b.tanaman), toNull(b.kegiatan)]
  );
  res.status(201).json({ status: 'success', message: 'Absen berhasil disimpan.', data: rows[0] });
}));

// POST /api/kehadiran   -> admin mengisi/mengubah kehadiran pekerja (upsert per hari)
router.post('/', adminOnly, wrap(async (req, res) => {
  const b = req.body;
  if (!b.pekerja_id) throw new HttpError(400, 'pekerja_id wajib diisi.');
  if (!VALID.includes(b.status)) throw new HttpError(400, 'Status kehadiran tidak valid.');
  const tanggal = isDate(b.tanggal) ? b.tanggal : (await query(`SELECT (NOW() AT TIME ZONE 'Asia/Jakarta')::date::text AS d`)).rows[0].d;

  const { rows } = await query(
    `INSERT INTO kehadiran (pekerja_id, tanggal, status, alasan, waktu, lahan, tanaman, kegiatan)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
     ON CONFLICT (pekerja_id, tanggal) DO UPDATE
       SET status = EXCLUDED.status, alasan = EXCLUDED.alasan,
           waktu = COALESCE(EXCLUDED.waktu, kehadiran.waktu)
     RETURNING *`,
    [Number(b.pekerja_id), tanggal, b.status, toNull(b.alasan), toNull(b.waktu), toNull(b.lahan), toNull(b.tanaman), toNull(b.kegiatan)]
  );
  res.status(201).json({ status: 'success', message: 'Kehadiran disimpan.', data: rows[0] });
}));

router.delete('/:id', adminOnly, wrap(async (req, res) => {
  const r = await query('DELETE FROM kehadiran WHERE id = $1', [Number(req.params.id)]);
  if (!r.rowCount) throw new HttpError(404, 'Data kehadiran tidak ditemukan.');
  res.json({ status: 'success', message: 'Data kehadiran dihapus.' });
}));

module.exports = router;

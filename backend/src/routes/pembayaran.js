const router = require('express').Router();
const { query } = require('../db');
const { verifyToken, adminOnly } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { wrap, HttpError, toNull, num, filePath, removeFile, periodeSekarang } = require('../utils/helpers');

router.use(verifyToken);

const SELECT = `
  SELECT pay.id, pay.pekerja_id, u.nama, pk.posisi, u.foto AS avatar,
         pay.periode, pay.bank, pay.no_rekening, pay.gaji, pay.status,
         pay.bukti_tf, pay.bukti_tf AS bukti_transfer, pay.tanggal_kirim, pay.created_at
  FROM pembayaran pay
  JOIN pekerja pk ON pk.id = pay.pekerja_id
  JOIN users u    ON u.id = pk.user_id
`;

// Pastikan setiap pekerja aktif punya baris gaji untuk periode berjalan
async function ensurePeriode(periode) {
  await query(
    `INSERT INTO pembayaran (pekerja_id, periode, bank, no_rekening, gaji)
     SELECT id, $1, bank, no_rekening, gaji FROM pekerja WHERE status = 'aktif'
     ON CONFLICT (pekerja_id, periode) DO NOTHING`,
    [periode]
  );
}

// GET /api/pembayaran?periode=Desember 2026&pekerja_id=1
//  - tanpa parameter  : gaji semua pekerja untuk periode berjalan (admin)
//  - user biasa       : otomatis hanya gaji miliknya sendiri
router.get('/', wrap(async (req, res) => {
  const where = []; const vals = [];
  const sekarang = periodeSekarang();
  let periode = req.query.periode;
  let pekerjaId = req.query.pekerja_id ? Number(req.query.pekerja_id) : null;

  if (req.user.role !== 'admin') {
    if (!req.user.pekerjaId) return res.json({ status: 'success', data: [] });
    pekerjaId = req.user.pekerjaId;
  }
  if (!periode && !pekerjaId) periode = sekarang;           // default admin: bulan ini
  if (periode === sekarang) await ensurePeriode(periode);

  if (periode) { vals.push(periode); where.push(`pay.periode = $${vals.length}`); }
  if (pekerjaId) { vals.push(pekerjaId); where.push(`pay.pekerja_id = $${vals.length}`); }

  const { rows } = await query(
    `${SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY pay.id DESC`, vals
  );
  res.json({ status: 'success', data: rows });
}));

// GET /api/pembayaran/saya  -> riwayat gaji milik pekerja yang login
router.get('/saya', wrap(async (req, res) => {
  if (!req.user.pekerjaId) return res.json({ status: 'success', data: [] });
  await ensurePeriode(periodeSekarang());
  const { rows } = await query(`${SELECT} WHERE pay.pekerja_id = $1 ORDER BY pay.id DESC`, [req.user.pekerjaId]);
  res.json({ status: 'success', data: rows });
}));

// GET /api/pembayaran/stats?periode=...
router.get('/stats', adminOnly, wrap(async (req, res) => {
  const periode = req.query.periode || periodeSekarang();
  const { rows } = await query(
    `SELECT status, COUNT(*) AS n, COALESCE(SUM(gaji),0) AS total
     FROM pembayaran WHERE periode = $1 GROUP BY status`, [periode]
  );
  const by = Object.fromEntries(rows.map((r) => [r.status, r]));
  const n = (s) => (by[s] ? by[s].n : 0);
  res.json({
    status: 'success',
    data: {
      periode,
      total: n('belum') + n('proses') + n('berhasil'),
      belum: n('belum'), proses: n('proses'), berhasil: n('berhasil'),
      total_gaji: rows.reduce((s, r) => s + r.total, 0),
    },
  });
}));

// POST /api/pembayaran/kirim-semua   { periode }  -> semua yang 'belum' jadi 'proses'
router.post('/kirim-semua', adminOnly, wrap(async (req, res) => {
  const periode = req.body.periode || periodeSekarang();
  const r = await query(
    `UPDATE pembayaran SET status = 'proses', tanggal_kirim = NOW()
     WHERE periode = $1 AND status = 'belum'`, [periode]
  );
  res.json({ status: 'success', message: `${r.rowCount} pembayaran diproses.`, data: { jumlah: r.rowCount } });
}));

router.post('/', adminOnly, wrap(async (req, res) => {
  const b = req.body;
  if (!b.pekerja_id) throw new HttpError(400, 'pekerja_id wajib diisi.');
  const { rows } = await query(
    `INSERT INTO pembayaran (pekerja_id, periode, bank, no_rekening, gaji, status)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
    [Number(b.pekerja_id), b.periode || periodeSekarang(), toNull(b.bank), toNull(b.no_rekening),
     num(b.gaji), ['belum', 'proses', 'berhasil'].includes(b.status) ? b.status : 'belum']
  );
  const r = await query(`${SELECT} WHERE pay.id = $1`, [rows[0].id]);
  res.status(201).json({ status: 'success', message: 'Pembayaran dibuat.', data: r.rows[0] });
}));

// PUT /api/pembayaran/:id   (JSON atau multipart dengan file `bukti_tf`)
router.put('/:id', adminOnly, upload.single('bukti_tf'), wrap(async (req, res) => {
  const id = Number(req.params.id);
  const cur = await query('SELECT bukti_tf, status, tanggal_kirim FROM pembayaran WHERE id = $1', [id]);
  if (!cur.rows[0]) throw new HttpError(404, 'Data pembayaran tidak ditemukan.');
  const b = req.body;

  const sets = []; const vals = [];
  const add = (c, v) => { vals.push(v); sets.push(`${c} = $${vals.length}`); };
  if (b.bank !== undefined) add('bank', toNull(b.bank));
  if (b.no_rekening !== undefined) add('no_rekening', toNull(b.no_rekening));
  if (b.gaji !== undefined) add('gaji', num(b.gaji));
  if (b.periode !== undefined) add('periode', b.periode);
  if (req.file) add('bukti_tf', filePath(req.file));
  if (b.status !== undefined) {
    if (!['belum', 'proses', 'berhasil'].includes(b.status)) throw new HttpError(400, 'Status tidak valid.');
    add('status', b.status);
    if (b.status !== 'belum' && !cur.rows[0].tanggal_kirim) sets.push('tanggal_kirim = NOW()');
  }
  if (!sets.length) throw new HttpError(400, 'Tidak ada data yang diubah.');

  vals.push(id);
  await query(`UPDATE pembayaran SET ${sets.join(', ')} WHERE id = $${vals.length}`, vals);
  if (req.file) removeFile(cur.rows[0].bukti_tf);

  const r = await query(`${SELECT} WHERE pay.id = $1`, [id]);
  res.json({ status: 'success', message: 'Pembayaran diupdate.', data: r.rows[0] });
}));

// PUT /api/pembayaran/:id/kirim   (multipart: file `bukti`)  -> tandai berhasil
router.put('/:id/kirim', adminOnly, upload.single('bukti'), wrap(async (req, res) => {
  const id = Number(req.params.id);
  const cur = await query('SELECT bukti_tf FROM pembayaran WHERE id = $1', [id]);
  if (!cur.rows[0]) throw new HttpError(404, 'Data pembayaran tidak ditemukan.');
  if (!req.file) throw new HttpError(400, 'File bukti transfer wajib diunggah.');

  await query(
    `UPDATE pembayaran SET bukti_tf = $1, status = 'berhasil', tanggal_kirim = NOW() WHERE id = $2`,
    [filePath(req.file), id]
  );
  removeFile(cur.rows[0].bukti_tf);
  const r = await query(`${SELECT} WHERE pay.id = $1`, [id]);
  res.json({ status: 'success', message: 'Gaji berhasil dikirim.', data: r.rows[0] });
}));

router.delete('/:id', adminOnly, wrap(async (req, res) => {
  const r = await query('DELETE FROM pembayaran WHERE id = $1 RETURNING bukti_tf', [Number(req.params.id)]);
  if (!r.rowCount) throw new HttpError(404, 'Data pembayaran tidak ditemukan.');
  removeFile(r.rows[0].bukti_tf);
  res.json({ status: 'success', message: 'Data pembayaran dihapus.' });
}));

module.exports = router;

const router = require('express').Router();
const { query, withTransaction } = require('../db');
const { verifyToken, adminOnly } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { wrap, HttpError, toNull, filePath } = require('../utils/helpers');

router.use(verifyToken);

const SELECT = `
  SELECT n.id, n.user_id, u.nama AS user_nama, n.berita_id, n.judul, n.deskripsi,
         n.kategori, n.gambar, n.status, n.pesan_admin, n.is_read, n.created_at
  FROM notifikasi n
  LEFT JOIN users u ON u.id = n.user_id
`;

// Tambahkan field yang dibaca halaman notifikasi milik user (title/message/type)
function forUser(n) {
  const typeMap = { approve: 'success', reject: 'danger', pending: 'warning' };
  let message;
  if (n.status === 'approve') {
    message = `Berita "${n.judul}" telah disetujui oleh Admin.${n.pesan_admin ? ' Pesan: ' + n.pesan_admin : ''}`;
  } else if (n.status === 'reject') {
    message = `Berita "${n.judul}" ditolak oleh Admin.${n.pesan_admin ? ' Alasan: ' + n.pesan_admin : ''}`;
  } else {
    message = `Berita "${n.judul}" sedang dalam proses review oleh Admin.`;
  }
  return { ...n, title: n.judul, message, type: typeMap[n.status] || 'info' };
}

// GET /api/notifikasi?status=pending      (admin)
router.get('/', adminOnly, wrap(async (req, res) => {
  const vals = []; const where = [];
  if (req.query.status && req.query.status !== 'semua') { vals.push(req.query.status); where.push(`n.status = $${vals.length}`); }
  const { rows } = await query(`${SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY n.created_at DESC`, vals);
  res.json({ status: 'success', data: rows });
}));

// GET /api/notifikasi/count/pending
//  admin -> jumlah pengajuan menunggu | user -> jumlah notifikasi belum dibaca
router.get('/count/pending', wrap(async (req, res) => {
  const r = req.user.role === 'admin'
    ? await query(`SELECT COUNT(*) AS total FROM notifikasi WHERE status = 'pending'`)
    : await query(`SELECT COUNT(*) AS total FROM notifikasi WHERE user_id = $1 AND is_read = FALSE`, [req.user.id]);
  res.json({ status: 'success', data: { total: r.rows[0].total } });
}));

// PUT /api/notifikasi/mark-all-read   { ids: [1,2,3] }
router.put('/mark-all-read', wrap(async (req, res) => {
  const ids = Array.isArray(req.body.ids) ? req.body.ids.map(Number).filter(Number.isInteger) : [];
  if (!ids.length) return res.json({ status: 'success', message: 'Tidak ada notifikasi.' });
  const r = await query(
    `UPDATE notifikasi SET is_read = TRUE WHERE id = ANY($1) AND ($2 OR user_id = $3)`,
    [ids, req.user.role === 'admin', req.user.id]
  );
  res.json({ status: 'success', message: `${r.rowCount} notifikasi ditandai dibaca.` });
}));

// GET /api/notifikasi/user/:user_id    (user hanya bisa melihat miliknya)
router.get('/user/:user_id', wrap(async (req, res) => {
  const uid = req.user.role === 'admin' ? Number(req.params.user_id) : req.user.id;
  const { rows } = await query(`${SELECT} WHERE n.user_id = $1 ORDER BY n.created_at DESC`, [uid]);
  res.json({ status: 'success', data: rows.map(forUser) });
}));

router.get('/:id', wrap(async (req, res) => {
  const { rows } = await query(`${SELECT} WHERE n.id = $1`, [Number(req.params.id)]);
  const n = rows[0];
  if (!n) throw new HttpError(404, 'Notifikasi tidak ditemukan.');
  if (req.user.role !== 'admin' && n.user_id !== req.user.id) throw new HttpError(403, 'Akses ditolak.');
  res.json({ status: 'success', data: forUser(n) });
}));

// POST /api/notifikasi  (multipart) -> pengajuan manual dari user
router.post('/', upload.single('gambar'), wrap(async (req, res) => {
  const { judul, deskripsi, kategori } = req.body;
  if (!judul) throw new HttpError(400, 'Judul wajib diisi.');
  const { rows } = await query(
    `INSERT INTO notifikasi (user_id, judul, deskripsi, kategori, gambar, status)
     VALUES ($1,$2,$3,$4,$5,'pending') RETURNING id`,
    [req.user.id, judul, toNull(deskripsi), toNull(kategori), filePath(req.file)]
  );
  res.status(201).json({ status: 'success', message: 'Pengajuan dikirim.', data: { id: rows[0].id } });
}));

// PUT /api/notifikasi/:id/approve   { pesan_admin }   -> berita ikut terbit
router.put('/:id/approve', adminOnly, wrap(async (req, res) => {
  const id = Number(req.params.id);
  await withTransaction(async (client) => {
    const n = await client.query(
      `UPDATE notifikasi SET status='approve', pesan_admin=$1, is_read=FALSE WHERE id=$2 RETURNING berita_id`,
      [toNull(req.body.pesan_admin), id]
    );
    if (!n.rows[0]) throw new HttpError(404, 'Notifikasi tidak ditemukan.');
    if (n.rows[0].berita_id) {
      await client.query(
        `UPDATE berita SET status='publish', pesan_admin=$1, updated_at=NOW() WHERE id=$2`,
        [toNull(req.body.pesan_admin), n.rows[0].berita_id]
      );
    }
  });
  res.json({ status: 'success', message: 'Pengajuan disetujui.' });
}));

// PUT /api/notifikasi/:id/reject   { pesan_admin }
router.put('/:id/reject', adminOnly, wrap(async (req, res) => {
  const id = Number(req.params.id);
  await withTransaction(async (client) => {
    const n = await client.query(
      `UPDATE notifikasi SET status='reject', pesan_admin=$1, is_read=FALSE WHERE id=$2 RETURNING berita_id`,
      [toNull(req.body.pesan_admin), id]
    );
    if (!n.rows[0]) throw new HttpError(404, 'Notifikasi tidak ditemukan.');
    if (n.rows[0].berita_id) {
      await client.query(
        `UPDATE berita SET status='reject', pesan_admin=$1, updated_at=NOW() WHERE id=$2`,
        [toNull(req.body.pesan_admin), n.rows[0].berita_id]
      );
    }
  });
  res.json({ status: 'success', message: 'Pengajuan ditolak.' });
}));

// PUT /api/notifikasi/:id/read
router.put('/:id/read', wrap(async (req, res) => {
  const r = await query(
    `UPDATE notifikasi SET is_read = TRUE WHERE id = $1 AND ($2 OR user_id = $3)`,
    [Number(req.params.id), req.user.role === 'admin', req.user.id]
  );
  if (!r.rowCount) throw new HttpError(404, 'Notifikasi tidak ditemukan.');
  res.json({ status: 'success', message: 'Ditandai sudah dibaca.' });
}));

router.delete('/:id', adminOnly, wrap(async (req, res) => {
  const r = await query('DELETE FROM notifikasi WHERE id = $1', [Number(req.params.id)]);
  if (!r.rowCount) throw new HttpError(404, 'Notifikasi tidak ditemukan.');
  res.json({ status: 'success', message: 'Notifikasi dihapus.' });
}));

module.exports = router;

const router = require('express').Router();
const { query, withTransaction } = require('../db');
const { verifyToken } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { wrap, HttpError, toNull, filePath, removeFile } = require('../utils/helpers');

const SELECT = `
  SELECT b.id, b.user_id, u.nama AS penulis, b.judul, b.kategori, b.deskripsi,
         b.gambar, b.status, b.pesan_admin, b.created_at, b.updated_at
  FROM berita b
  LEFT JOIN users u ON u.id = b.user_id
`;

// Nama kategori boleh dikirim sebagai teks ("Pertanian") atau id numerik
async function kategoriNama(val) {
  if (val === undefined || val === null || val === '' || val === 'semua') return null;
  if (/^\d+$/.test(String(val))) {
    const r = await query('SELECT nama FROM kategori WHERE id = $1', [Number(val)]);
    return r.rows[0] ? r.rows[0].nama : '__none__';
  }
  return String(val);
}

// ---------------------------------------------------------------------
// PUBLIK (dipakai website statis, tanpa login)
// GET /api/berita/public?kategori_id=...&limit=6
// ---------------------------------------------------------------------
router.get('/public', wrap(async (req, res) => {
  const vals = []; const where = [`b.status = 'publish'`];
  const kat = await kategoriNama(req.query.kategori_id);
  if (kat) { vals.push(kat); where.push(`LOWER(b.kategori) = LOWER($${vals.length})`); }
  let limit = '';
  if (req.query.limit && Number(req.query.limit) > 0) { vals.push(Math.min(Number(req.query.limit), 100)); limit = `LIMIT $${vals.length}`; }

  const { rows } = await query(`${SELECT} WHERE ${where.join(' AND ')} ORDER BY b.created_at DESC ${limit}`, vals);
  res.json({ status: 'success', data: rows });
}));

// ---------------------------------------------------------------------
// Semua route di bawah ini wajib login
// ---------------------------------------------------------------------
router.use(verifyToken);

// GET /api/berita/kategori/list -> ["Pertanian","Teknologi",...]  (array string)
router.get('/kategori/list', wrap(async (req, res) => {
  const { rows } = await query('SELECT nama FROM kategori ORDER BY nama');
  res.json({ status: 'success', data: rows.map((r) => r.nama) });
}));

// Untuk user biasa, status 'publish' ditampilkan sebagai 'approve' (sesuai UI mereka)
const forUser = (row) => (row.status === 'publish' ? { ...row, status: 'approve' } : row);

// GET /api/berita?kategori_id=...&status=...
router.get('/', wrap(async (req, res) => {
  const isAdmin = req.user.role === 'admin';
  const vals = []; const where = [];

  const kat = await kategoriNama(req.query.kategori_id);
  if (kat) { vals.push(kat); where.push(`LOWER(b.kategori) = LOWER($${vals.length})`); }

  let status = req.query.status;
  if (status && status !== 'semua') {
    if (!isAdmin && status === 'approve') status = 'publish';
    vals.push(status); where.push(`b.status = $${vals.length}`);
  } else if (isAdmin) {
    where.push(`b.status IN ('publish','draft')`); // pengajuan user ada di menu notifikasi admin
  }
  if (!isAdmin) { vals.push(req.user.id); where.push(`b.user_id = $${vals.length}`); }

  const { rows } = await query(
    `${SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY b.created_at DESC`, vals
  );
  res.json({ status: 'success', data: isAdmin ? rows : rows.map(forUser) });
}));

// POST /api/berita  (multipart: judul, kategori, deskripsi, status, gambar)
router.post('/', upload.single('gambar'), wrap(async (req, res) => {
  const { judul, kategori, deskripsi } = req.body;
  if (!judul || !deskripsi) throw new HttpError(400, 'Judul dan deskripsi wajib diisi.');
  const isAdmin = req.user.role === 'admin';
  const status = isAdmin ? (req.body.status === 'draft' ? 'draft' : 'publish') : 'pending';
  const gambar = filePath(req.file);

  const id = await withTransaction(async (client) => {
    const b = await client.query(
      `INSERT INTO berita (user_id, judul, kategori, deskripsi, gambar, status)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
      [req.user.id, judul.trim(), toNull(kategori), deskripsi, gambar, status]
    );
    // Pengajuan dari user -> otomatis muncul di notifikasi admin
    if (!isAdmin) {
      await client.query(
        `INSERT INTO notifikasi (user_id, berita_id, judul, deskripsi, kategori, gambar, status)
         VALUES ($1,$2,$3,$4,$5,$6,'pending')`,
        [req.user.id, b.rows[0].id, judul.trim(), deskripsi, toNull(kategori), gambar]
      );
    }
    return b.rows[0].id;
  });

  const r = await query(`${SELECT} WHERE b.id = $1`, [id]);
  res.status(201).json({
    status: 'success',
    message: isAdmin ? 'Berita berhasil ditambahkan.' : 'Berita dikirim dan menunggu persetujuan admin.',
    data: isAdmin ? r.rows[0] : forUser(r.rows[0]),
  });
}));

// PUT /api/berita/:id
router.put('/:id', upload.single('gambar'), wrap(async (req, res) => {
  const id = Number(req.params.id);
  const isAdmin = req.user.role === 'admin';
  const cur = await query('SELECT * FROM berita WHERE id = $1', [id]);
  const old = cur.rows[0];
  if (!old) throw new HttpError(404, 'Berita tidak ditemukan.');
  if (!isAdmin && old.user_id !== req.user.id) throw new HttpError(403, 'Anda tidak boleh mengubah berita ini.');
  if (!isAdmin && old.status === 'publish') throw new HttpError(400, 'Berita yang sudah disetujui tidak dapat diubah.');

  const b = req.body;
  const judul = b.judul ?? old.judul;
  const kategori = b.kategori !== undefined ? toNull(b.kategori) : old.kategori;
  const deskripsi = b.deskripsi ?? old.deskripsi;
  const gambar = req.file ? filePath(req.file) : old.gambar;
  const status = isAdmin ? (['publish', 'draft'].includes(b.status) ? b.status : old.status) : 'pending';

  await withTransaction(async (client) => {
    await client.query(
      `UPDATE berita SET judul=$1, kategori=$2, deskripsi=$3, gambar=$4, status=$5,
              pesan_admin = CASE WHEN $6 THEN NULL ELSE pesan_admin END, updated_at = NOW()
       WHERE id = $7`,
      [judul, kategori, deskripsi, gambar, status, !isAdmin, id]
    );
    if (!isAdmin) {
      // ajukan ulang: reset notifikasi terkait menjadi pending
      const n = await client.query(
        `UPDATE notifikasi SET judul=$1, deskripsi=$2, kategori=$3, gambar=$4,
                status='pending', pesan_admin=NULL, is_read=FALSE
         WHERE berita_id = $5`, [judul, deskripsi, kategori, gambar, id]
      );
      if (!n.rowCount) {
        await client.query(
          `INSERT INTO notifikasi (user_id, berita_id, judul, deskripsi, kategori, gambar, status)
           VALUES ($1,$2,$3,$4,$5,$6,'pending')`, [req.user.id, id, judul, deskripsi, kategori, gambar]
        );
      }
    }
  });
  if (req.file) removeFile(old.gambar);

  const r = await query(`${SELECT} WHERE b.id = $1`, [id]);
  res.json({ status: 'success', message: 'Berita berhasil diupdate.', data: isAdmin ? r.rows[0] : forUser(r.rows[0]) });
}));

router.delete('/:id', wrap(async (req, res) => {
  const id = Number(req.params.id);
  const cur = await query('SELECT user_id, gambar FROM berita WHERE id = $1', [id]);
  if (!cur.rows[0]) throw new HttpError(404, 'Berita tidak ditemukan.');
  if (req.user.role !== 'admin' && cur.rows[0].user_id !== req.user.id) {
    throw new HttpError(403, 'Anda tidak boleh menghapus berita ini.');
  }
  await query('DELETE FROM berita WHERE id = $1', [id]);
  removeFile(cur.rows[0].gambar);
  res.json({ status: 'success', message: 'Berita berhasil dihapus.' });
}));

module.exports = router;

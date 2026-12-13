const router = require('express').Router();
const { query } = require('../db');
const { verifyToken } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { wrap, HttpError, toNull, num, filePath, removeFile } = require('../utils/helpers');

router.use(verifyToken);

const SELECT = `
  SELECT k.id, k.user_id, u.nama AS dicatat_oleh, k.nama, k.no_telepon, k.alamat, k.produk,
         k.jumlah_kg, k.harga_per_kg, k.total_harga, k.tanggal, k.status,
         k.keterangan, k.bukti_gambar, k.created_at
  FROM transaksi_konsumen k
  LEFT JOIN users u ON u.id = k.user_id
`;

// Admin melihat semua transaksi, user hanya transaksi yang ia catat sendiri
async function loadOwned(req, id) {
  const { rows } = await query('SELECT user_id, bukti_gambar FROM transaksi_konsumen WHERE id = $1', [id]);
  const row = rows[0];
  if (!row) throw new HttpError(404, 'Transaksi tidak ditemukan.');
  if (req.user.role !== 'admin' && row.user_id !== req.user.id) throw new HttpError(403, 'Akses ditolak.');
  return row;
}

router.get('/', wrap(async (req, res) => {
  const isAdmin = req.user.role === 'admin';
  const { rows } = await query(
    `${SELECT} ${isAdmin ? '' : 'WHERE k.user_id = $1'} ORDER BY k.tanggal DESC, k.id DESC`,
    isAdmin ? [] : [req.user.id]
  );
  res.json({ status: 'success', data: rows });
}));

router.get('/:id', wrap(async (req, res) => {
  await loadOwned(req, Number(req.params.id));
  const { rows } = await query(`${SELECT} WHERE k.id = $1`, [Number(req.params.id)]);
  res.json({ status: 'success', data: rows[0] });
}));

function parse(b) {
  if (!b.nama || !b.produk || b.jumlah_kg === undefined || b.harga_per_kg === undefined) {
    throw new HttpError(400, 'Nama, produk, jumlah (kg), dan harga per kg wajib diisi.');
  }
  const jumlah = num(b.jumlah_kg, NaN); const harga = num(b.harga_per_kg, NaN);
  if (!(jumlah > 0) || !(harga >= 0)) throw new HttpError(400, 'Jumlah dan harga harus berupa angka yang valid.');
  return {
    nama: b.nama.trim(), no_telepon: toNull(b.no_telepon), alamat: toNull(b.alamat), produk: b.produk.trim(),
    jumlah_kg: jumlah, harga_per_kg: harga, tanggal: toNull(b.tanggal),
    status: ['selesai', 'pending', 'batal'].includes(b.status) ? b.status : 'selesai',
    keterangan: toNull(b.keterangan),
  };
}

// multipart: nama, no_telepon, alamat, produk, jumlah_kg, harga_per_kg, tanggal, status, keterangan, gambar
router.post('/', upload.single('gambar'), wrap(async (req, res) => {
  const f = parse(req.body);
  const { rows } = await query(
    `INSERT INTO transaksi_konsumen
       (user_id, nama, no_telepon, alamat, produk, jumlah_kg, harga_per_kg, tanggal, status, keterangan, bukti_gambar)
     VALUES ($1,$2,$3,$4,$5,$6,$7,COALESCE($8::date, CURRENT_DATE),$9,$10,$11) RETURNING id`,
    [req.user.id, f.nama, f.no_telepon, f.alamat, f.produk, f.jumlah_kg, f.harga_per_kg, f.tanggal, f.status, f.keterangan, filePath(req.file)]
  );
  const r = await query(`${SELECT} WHERE k.id = $1`, [rows[0].id]);
  res.status(201).json({ status: 'success', message: 'Transaksi ditambahkan.', data: r.rows[0] });
}));

router.put('/:id', upload.single('gambar'), wrap(async (req, res) => {
  const id = Number(req.params.id);
  const old = await loadOwned(req, id);
  const f = parse(req.body);
  await query(
    `UPDATE transaksi_konsumen SET nama=$1, no_telepon=$2, alamat=$3, produk=$4, jumlah_kg=$5, harga_per_kg=$6,
            tanggal=COALESCE($7::date, tanggal), status=$8, keterangan=$9, bukti_gambar=COALESCE($10, bukti_gambar)
     WHERE id=$11`,
    [f.nama, f.no_telepon, f.alamat, f.produk, f.jumlah_kg, f.harga_per_kg, f.tanggal, f.status, f.keterangan, filePath(req.file), id]
  );
  if (req.file) removeFile(old.bukti_gambar);
  const r = await query(`${SELECT} WHERE k.id = $1`, [id]);
  res.json({ status: 'success', message: 'Transaksi diupdate.', data: r.rows[0] });
}));

router.delete('/:id', wrap(async (req, res) => {
  const id = Number(req.params.id);
  const old = await loadOwned(req, id);
  await query('DELETE FROM transaksi_konsumen WHERE id = $1', [id]);
  removeFile(old.bukti_gambar);
  res.json({ status: 'success', message: 'Transaksi dihapus.' });
}));

module.exports = router;

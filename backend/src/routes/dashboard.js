const router = require('express').Router();
const { query } = require('../db');
const { verifyToken, adminOnly } = require('../middleware/auth');
const { wrap, periodeSekarang } = require('../utils/helpers');

router.use(verifyToken);

// GET /api/dashboard  -> ringkasan untuk dashboard admin
router.get('/', adminOnly, wrap(async (req, res) => {
  const periode = periodeSekarang();
  const today = `(NOW() AT TIME ZONE 'Asia/Jakarta')::date`;

  const [pekerja, hadir, bayar, lahan, tanaman, panen, aktivitas, populer] = await Promise.all([
    query(`SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE status='aktif') AS aktif FROM pekerja`),
    query(`SELECT status, COUNT(*) AS n FROM kehadiran WHERE tanggal = ${today} GROUP BY status`),
    query(`SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE status='berhasil') AS berhasil
           FROM pembayaran WHERE periode = $1`, [periode]),
    query(`SELECT COUNT(*) AS total, COALESCE(SUM(luas),0) AS luas FROM lahan`),
    query(`SELECT COUNT(*) AS total FROM tanaman`),
    query(`SELECT COUNT(*) AS total, COALESCE(SUM(jumlah_panen),0) AS produksi FROM panen`),
    query(`SELECT u.nama, k.status, k.created_at
           FROM kehadiran k JOIN pekerja pk ON pk.id = k.pekerja_id JOIN users u ON u.id = pk.user_id
           ORDER BY k.created_at DESC LIMIT 10`),
    query(`SELECT t.nama AS nama_tanaman, COALESCE(SUM(t.luas),0) AS total_luas,
                  MAX(t.lama_panen) AS lama_panen, COALESCE(SUM(pn.total),0) AS total_produksi
           FROM tanaman t
           LEFT JOIN (SELECT id_tanaman, SUM(jumlah_panen) AS total FROM panen GROUP BY id_tanaman) pn
                  ON pn.id_tanaman = t.id
           GROUP BY t.nama ORDER BY total_produksi DESC, total_luas DESC LIMIT 5`),
  ]);

  const c = Object.fromEntries(hadir.rows.map((r) => [r.status, r.n]));
  const totalKehadiran = hadir.rows.reduce((s, r) => s + r.n, 0);

  res.json({
    status: 'success',
    data: {
      total_pekerja: pekerja.rows[0].total,
      pekerja_aktif: pekerja.rows[0].aktif,
      total_kehadiran: totalKehadiran,
      kehadiran_hadir: c.hadir || 0,
      kehadiran_izin: c.izin || 0,
      kehadiran_sakit: c.sakit || 0,
      kehadiran_alpha: (c.alpha || 0) + (c.alfa || 0) + (c.tidak || 0),
      total_pembayaran: bayar.rows[0].total,
      pembayaran_berhasil: bayar.rows[0].berhasil,
      total_lahan: lahan.rows[0].total,
      total_luas_lahan: lahan.rows[0].luas,
      total_tanaman: tanaman.rows[0].total,
      total_panen: panen.rows[0].total,
      total_produksi_panen: panen.rows[0].produksi,
      aktivitas_terbaru: aktivitas.rows,
      tanaman_populer: populer.rows,
    },
  });
}));

module.exports = router;

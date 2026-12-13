// =====================================================================
//  npm run db:seed   -> isi akun admin + data contoh (aman dijalankan ulang)
// =====================================================================
require('dotenv').config({ quiet: true });
const bcrypt = require('bcryptjs');
const { pool, query } = require('../db');
const { periodeSekarang } = require('../utils/helpers');

const count = async (table) => (await query(`SELECT COUNT(*) AS n FROM ${table}`)).rows[0].n;

async function main() {
  // ---------- ADMIN ----------
  const adminUser = process.env.ADMIN_USERNAME || 'admin';
  const adminPass = process.env.ADMIN_PASSWORD || 'admin123';
  const adminMail = process.env.ADMIN_EMAIL || 'admin@pertanian.local';
  const a = await query(
    `INSERT INTO users (nama, username, email, password, role)
     VALUES ('Administrator', $1, $2, $3, 'admin') ON CONFLICT (username) DO NOTHING RETURNING id`,
    [adminUser, adminMail, await bcrypt.hash(adminPass, 10)]
  );
  console.log(a.rowCount ? `✅ Admin dibuat  → username: ${adminUser} | password: ${adminPass}` : 'ℹ️  Admin sudah ada.');

  // ---------- KATEGORI ----------
  for (const [nama, icon] of [['Pertanian', 'leaf-outline'], ['Teknologi', 'hardware-chip-outline'],
    ['Pasar & Harga', 'trending-up-outline'], ['Pelatihan', 'school-outline'], ['Komunitas', 'people-outline']]) {
    await query('INSERT INTO kategori (nama, icon) VALUES ($1,$2) ON CONFLICT (nama) DO NOTHING', [nama, icon]);
  }

  // ---------- LAHAN & TANAMAN ----------
  if ((await count('lahan')) === 0) {
    const lahan = [
      ['A', 2, 'Desa Sukamaju, Kec. X', '2024-01-01', 85, 'aktif', '#2e7d32', '#4caf50'],
      ['B', 1.5, 'Desa Sukamaju, Kec. X', '2024-02-15', 70, 'aktif', '#1a472a', '#388e3c'],
      ['C', 0.8, 'Desa Sukamaju, Kec. X', '2024-03-01', 95, 'panen', '#f57c00', '#ffa726'],
      ['D', 1.2, 'Desa Sukamaju, Kec. X', '2024-04-01', 45, 'aktif', '#7b1fa2', '#ab47bc'],
      ['E', 1.0, 'Desa Sukamaju, Kec. X', '2024-05-01', 100, 'selesai', '#0277bd', '#42a5f5'],
    ];
    const ids = {};
    for (const l of lahan) {
      const r = await query(
        `INSERT INTO lahan (nama, luas, lokasi, tanggal_buka, tanggal_tanam, progress, status, warna, warna2)
         VALUES ($1,$2,$3,$4,$4,$5,$6,$7,$8) RETURNING id`, l
      );
      ids[l[0]] = r.rows[0].id;
    }
    const tanaman = [
      ['Padi', 'Ciherang', 'A', 2, 85, 'aktif', '#2e7d32', 120],
      ['Jagung', 'Pioneer', 'B', 1.5, 70, 'aktif', '#f57c00', 100],
      ['Cabai', 'Rawit Hijau', 'C', 0.8, 95, 'panen', '#c62828', 90],
      ['Kedelai', 'Anjasmoro', 'D', 1.2, 45, 'aktif', '#7b1fa2', 85],
      ['Kacang Tanah', 'Domba', 'E', 1.0, 100, 'selesai', '#0277bd', 95],
    ];
    const tid = {};
    for (const t of tanaman) {
      const r = await query(
        `INSERT INTO tanaman (nama, varietas, lahan_id, luas, progress, status, warna, lama_panen)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
        [t[0], t[1], ids[t[2]], t[3], t[4], t[5], t[6], t[7]]
      );
      tid[t[0]] = { id: r.rows[0].id, lahan: ids[t[2]] };
    }
    const panen = [
      ['Cabai', '2026-11-20', 320, 'berhasil'], ['Kacang Tanah', '2026-11-05', 540, 'berhasil'],
      ['Padi', '2026-10-15', 1800, 'berhasil'], ['Jagung', '2026-12-01', 400, 'proses'],
    ];
    for (const p of panen) {
      await query(
        `INSERT INTO panen (id_tanaman, id_lahan, tanggal_panen, jumlah_panen, satuan, kualitas)
         VALUES ($1,$2,$3,$4,'Kg',$5)`, [tid[p[0]].id, tid[p[0]].lahan, p[1], p[2], p[3]]
      );
    }
    console.log('✅ Contoh lahan, tanaman, dan panen dibuat.');
  }

  // ---------- PEKERJA DEMO ----------
  if ((await count('pekerja')) === 0) {
    const lahanA = (await query(`SELECT id FROM lahan WHERE nama = 'A'`)).rows[0];
    const demo = [
      ['Budi Santoso', 'budi', 'budi@pertanian.local', 'Kepala Lahan', 'BCA', '1234567801'],
      ['Siti Aminah', 'siti', 'siti@pertanian.local', 'Petani', 'BRI', '1234567802'],
      ['Agus Wijaya', 'agus', 'agus@pertanian.local', 'Pemanen', 'Mandiri', '1234567803'],
    ];
    const hash = await bcrypt.hash('user123', 10);
    for (const d of demo) {
      const u = await query(
        `INSERT INTO users (nama, username, email, password, role) VALUES ($1,$2,$3,$4,'user')
         ON CONFLICT (username) DO NOTHING RETURNING id`, [d[0], d[1], d[2], hash]
      );
      if (u.rows[0]) {
        await query(
          `INSERT INTO pekerja (user_id, posisi, lahan_id, kegiatan, bank, no_rekening)
           VALUES ($1,$2,$3,'Perawatan tanaman',$4,$5)`,
          [u.rows[0].id, d[3], lahanA ? lahanA.id : null, d[4], d[5]]
        );
      }
    }
    console.log('✅ 3 pekerja demo dibuat (budi / siti / agus, password: user123).');
  }

  // ---------- BERITA ----------
  if ((await count('berita')) === 0) {
    const adm = (await query(`SELECT id FROM users WHERE role='admin' ORDER BY id LIMIT 1`)).rows[0];
    const berita = [
      ['Teknologi Irigasi Tetes Hemat Air untuk Lahan Kecil', 'Teknologi',
        'Irigasi tetes terbukti menghemat penggunaan air hingga 60% dibanding irigasi konvensional dan cocok untuk lahan sempit.'],
      ['Pelatihan Pengendalian Hama Terpadu Dibuka untuk Petani', 'Pelatihan',
        'Pelatihan gratis mengenai pengendalian hama terpadu akan diselenggarakan bulan depan di balai desa.'],
    ];
    for (const b of berita) {
      await query(
        `INSERT INTO berita (user_id, judul, kategori, deskripsi, status) VALUES ($1,$2,$3,$4,'publish')`,
        [adm ? adm.id : null, b[0], b[1], b[2]]
      );
    }
    console.log('✅ Contoh berita dibuat.');
  }

  // ---------- KONSUMEN ----------
  if ((await count('transaksi_konsumen')) === 0) {
    const adm = (await query(`SELECT id FROM users WHERE role='admin' ORDER BY id LIMIT 1`)).rows[0];
    const tr = [
      ['CV Sumber Pangan', 'Cabai', 120, 35000, '2026-11-21', 'selesai'],
      ['Toko Tani Jaya', 'Kacang Tanah', 200, 18000, '2026-11-10', 'selesai'],
      ['Pasar Induk', 'Padi', 1000, 6500, '2026-12-05', 'pending'],
    ];
    for (const t of tr) {
      await query(
        `INSERT INTO transaksi_konsumen (user_id, nama, produk, jumlah_kg, harga_per_kg, tanggal, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`, [adm ? adm.id : null, ...t]
      );
    }
    console.log('✅ Contoh transaksi konsumen dibuat.');
  }

  // ---------- GAJI PERIODE BERJALAN ----------
  const per = periodeSekarang();
  await query(
    `INSERT INTO pembayaran (pekerja_id, periode, bank, no_rekening, gaji)
     SELECT id, $1, bank, no_rekening, gaji FROM pekerja WHERE status='aktif'
     ON CONFLICT (pekerja_id, periode) DO NOTHING`, [per]
  );
  console.log(`✅ Data gaji periode ${per} disiapkan.`);
  console.log('\n🎉 Seed selesai.');
}

main()
  .catch((e) => { console.error('❌ Seed gagal:', e.message); process.exitCode = 1; })
  .finally(() => pool.end());

# Backend Pertanian (Express + PostgreSQL)

Backend untuk project Ionic `Project1`. Frontend Anda sudah memanggil `http://localhost:3000/api`,
jadi backend ini dibuat mengikuti persis endpoint & format respons di `src/app/services/api.ts`.

```
Ionic/Angular  --HTTP (JSON)-->  Express (backend ini)  --pg-->  PostgreSQL
```
Angular tidak bisa konek langsung ke PostgreSQL; sambungannya lewat backend ini (file `src/db.js`).

## Cara menjalankan

1. Pasang **PostgreSQL** (https://www.postgresql.org/download/) dan **Node.js 18+**. Ingat password user `postgres`.
2. Buka terminal di folder `backend`:
   ```bash
   npm install
   copy .env.example .env        # Windows   (Mac/Linux: cp .env.example .env)
   ```
3. Edit `.env`: isi `DB_PASSWORD` (password PostgreSQL Anda) dan `JWT_SECRET` (string acak panjang).
4. Buat database + tabel + data contoh:
   ```bash
   npm run db:setup
   ```
   (atau terpisah: `npm run db:init` lalu `npm run db:seed`. Alternatif manual: `psql -U postgres -c "CREATE DATABASE pertanian_db"` lalu `psql -U postgres -d pertanian_db -f database/schema.sql`)
5. Jalankan server:
   ```bash
   npm start          # atau: npm run dev  (auto-restart)
   ```
   Cek di browser: http://localhost:3000/api/test  -> harus muncul "Backend & PostgreSQL terhubung".
6. Jalankan frontend seperti biasa (`ionic serve`). Halaman login akan menampilkan "Backend terhubung".

## Akun contoh (dari `npm run db:seed`)
| Peran | Username | Password |
|---|---|---|
| Admin | `admin` | `admin123` |
| Pekerja | `budi`, `siti`, `agus` | `user123` |

**Ganti password admin sebelum dipakai sungguhan.** Akun baru bisa mendaftar lewat halaman register.

## Struktur
```
backend/
├─ database/schema.sql      <- skema tabel PostgreSQL
├─ src/db.js                <- koneksi PostgreSQL (pool)
├─ src/server.js            <- Express, CORS, upload, error handler
├─ src/middleware/          <- JWT & hak akses, upload file (multer)
├─ src/routes/              <- 1 file per fitur (auth, pekerja, kehadiran, pembayaran, berita, ...)
├─ src/scripts/             <- init-db.js, seed.js
└─ uploads/                 <- gambar berita, bukti transfer, bukti transaksi
```

## Tabel
`users`, `pekerja`, `kehadiran`, `pembayaran`, `lahan`, `tanaman`, `panen`, `berita`, `kategori`,
`notifikasi`, `transaksi_konsumen`.

## Aturan akses
- **Admin**: semua fitur.
- **User/pekerja**: hanya data miliknya (absen, gaji, lahan, notifikasi, berita & transaksi yang ia buat).
- Berita dari user berstatus `pending` dan muncul di Notifikasi admin; saat disetujui berita terbit di website publik
  (`GET /api/berita/public`), saat ditolak user bisa merevisi dan mengajukan ulang.
- Data gaji bulan berjalan dibuat otomatis untuk semua pekerja aktif saat admin membuka halaman Pembayaran.

## Catatan penting
- **Dicoba di HP/APK?** `localhost` di HP bukan komputer Anda. Ganti `http://localhost:3000` dengan IP komputer
  (mis. `http://192.168.1.10:3000`) di `services/api.ts`, `pembayaran.page.ts`, `notifikasi.page.ts`, halaman Users berita/konsumen,
  dan 2 file JS di `assets/website`; tambahkan origin-nya di `CORS_ORIGINS`.
- Halaman admin **Lahan** (`lahan.page.ts`) di frontend masih memakai data dummy dan belum memanggil API
  (endpoint `/api/lahan` sudah siap dipakai).
- Tanggal absen di frontend dibuat dengan `toISOString()` (UTC), sehingga sebelum jam 07.00 WIB tanggalnya bisa
  mundur sehari. Backend memakai tanggal kiriman frontend agar konsisten.
- Untuk production: pakai HTTPS, `CORS_ORIGINS` spesifik (bukan `*`), `JWT_SECRET` kuat, dan jangan commit file `.env`.

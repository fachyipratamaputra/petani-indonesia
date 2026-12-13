-- =====================================================================
--  SKEMA DATABASE PostgreSQL - Aplikasi Manajemen Pertanian (Ionic)
--  Dijalankan oleh:  npm run db:init   (atau manual lewat psql)
--  Aman dijalankan berulang kali (IF NOT EXISTS).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. USERS  (akun login: admin & user/pekerja)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id          SERIAL PRIMARY KEY,
    nama        VARCHAR(100) NOT NULL,
    username    VARCHAR(50)  NOT NULL UNIQUE,
    email       VARCHAR(100) NOT NULL UNIQUE,
    password    VARCHAR(255) NOT NULL,                 -- hash bcrypt, BUKAN teks asli
    role        VARCHAR(10)  NOT NULL DEFAULT 'user'
                CHECK (role IN ('admin', 'user')),
    foto        VARCHAR(255),
    no_telepon  VARCHAR(20),
    alamat      TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- 2. KATEGORI (kategori berita)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS kategori (
    id          SERIAL PRIMARY KEY,
    nama        VARCHAR(100) NOT NULL UNIQUE,
    icon        VARCHAR(100),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- 3. LAHAN
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS lahan (
    id            SERIAL PRIMARY KEY,
    nama          VARCHAR(100) NOT NULL,
    luas          NUMERIC(10,2) NOT NULL DEFAULT 0,      -- hektar
    lokasi        VARCHAR(255),
    tanggal_buka  DATE,
    tanggal_tanam DATE,
    progress      INTEGER NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
    status        VARCHAR(20) NOT NULL DEFAULT 'aktif',  -- aktif | ditanami | panen | selesai
    warna         VARCHAR(20) DEFAULT '#2e7d32',
    warna2        VARCHAR(20) DEFAULT '#4caf50',
    gambar        VARCHAR(255),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- 4. PEKERJA  (detail karyawan; 1 pekerja = 1 akun user)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS pekerja (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    posisi      VARCHAR(50)  NOT NULL DEFAULT 'Petani',
    lahan_id    INTEGER REFERENCES lahan(id) ON DELETE SET NULL,
    kegiatan    VARCHAR(150),
    bank        VARCHAR(50),
    no_rekening VARCHAR(50),
    gaji        NUMERIC(14,2) NOT NULL DEFAULT 3500000,
    status      VARCHAR(10) NOT NULL DEFAULT 'aktif'
                CHECK (status IN ('aktif', 'nonaktif')),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- 5. TANAMAN
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tanaman (
    id          SERIAL PRIMARY KEY,
    nama        VARCHAR(100) NOT NULL,
    varietas    VARCHAR(100),
    lahan_id    INTEGER REFERENCES lahan(id) ON DELETE SET NULL,
    luas        NUMERIC(10,2) NOT NULL DEFAULT 0,
    progress    INTEGER NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
    status      VARCHAR(20) NOT NULL DEFAULT 'aktif',    -- aktif | panen | selesai
    warna       VARCHAR(20) DEFAULT '#2e7d32',
    lama_panen  INTEGER,                                 -- hari
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- 6. PANEN
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS panen (
    id            SERIAL PRIMARY KEY,
    id_tanaman    INTEGER REFERENCES tanaman(id) ON DELETE SET NULL,
    id_lahan      INTEGER REFERENCES lahan(id)   ON DELETE SET NULL,
    tanggal_panen DATE NOT NULL,
    jumlah_panen  NUMERIC(12,2) NOT NULL DEFAULT 0,
    satuan        VARCHAR(10) NOT NULL DEFAULT 'Kg',
    kualitas      VARCHAR(10) NOT NULL DEFAULT 'berhasil'
                  CHECK (kualitas IN ('berhasil', 'proses', 'gagal')),
    keterangan    TEXT,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- 7. KEHADIRAN
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS kehadiran (
    id          SERIAL PRIMARY KEY,
    pekerja_id  INTEGER NOT NULL REFERENCES pekerja(id) ON DELETE CASCADE,
    tanggal     DATE NOT NULL DEFAULT CURRENT_DATE,
    status      VARCHAR(10) NOT NULL
                CHECK (status IN ('hadir', 'izin', 'sakit', 'alpha', 'alfa', 'tidak')),
    alasan      TEXT,
    waktu       VARCHAR(10),                              -- jam absen, contoh '07:45'
    lahan       VARCHAR(100),
    tanaman     VARCHAR(100),
    kegiatan    VARCHAR(150),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (pekerja_id, tanggal)                          -- 1 absen per hari
);

-- ---------------------------------------------------------------------
-- 8. PEMBAYARAN (gaji)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS pembayaran (
    id            SERIAL PRIMARY KEY,
    pekerja_id    INTEGER NOT NULL REFERENCES pekerja(id) ON DELETE CASCADE,
    periode       VARCHAR(30) NOT NULL,                   -- teks, contoh 'Desember 2026'
    bank          VARCHAR(50),
    no_rekening   VARCHAR(50),
    gaji          NUMERIC(14,2) NOT NULL DEFAULT 0,
    status        VARCHAR(10) NOT NULL DEFAULT 'belum'
                  CHECK (status IN ('belum', 'proses', 'berhasil')),
    bukti_tf      VARCHAR(255),
    tanggal_kirim TIMESTAMPTZ,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (pekerja_id, periode)
);

-- ---------------------------------------------------------------------
-- 9. BERITA
--   status admin : publish | draft
--   status user  : pending | (publish -> tampil 'approve') | reject
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS berita (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER REFERENCES users(id) ON DELETE SET NULL,
    judul       VARCHAR(255) NOT NULL,
    kategori    VARCHAR(100),
    deskripsi   TEXT NOT NULL,
    gambar      VARCHAR(255),
    status      VARCHAR(10) NOT NULL DEFAULT 'draft'
                CHECK (status IN ('publish', 'draft', 'pending', 'reject')),
    pesan_admin TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- 10. NOTIFIKASI  (pengajuan berita user -> disetujui/ditolak admin)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notifikasi (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER REFERENCES users(id) ON DELETE CASCADE,
    berita_id   INTEGER REFERENCES berita(id) ON DELETE CASCADE,
    judul       VARCHAR(255) NOT NULL,
    deskripsi   TEXT,
    kategori    VARCHAR(100),
    gambar      VARCHAR(255),
    status      VARCHAR(10) NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending', 'approve', 'reject')),
    pesan_admin TEXT,
    is_read     BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- 11. TRANSAKSI KONSUMEN
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS transaksi_konsumen (
    id            SERIAL PRIMARY KEY,
    user_id       INTEGER REFERENCES users(id) ON DELETE SET NULL,
    nama          VARCHAR(100) NOT NULL,
    no_telepon    VARCHAR(20),
    alamat        TEXT,
    produk        VARCHAR(100) NOT NULL,
    jumlah_kg     NUMERIC(12,2) NOT NULL,
    harga_per_kg  NUMERIC(14,2) NOT NULL,
    total_harga   NUMERIC(16,2) GENERATED ALWAYS AS (jumlah_kg * harga_per_kg) STORED,
    tanggal       DATE NOT NULL DEFAULT CURRENT_DATE,
    status        VARCHAR(10) NOT NULL DEFAULT 'selesai'
                  CHECK (status IN ('selesai', 'pending', 'batal')),
    keterangan    TEXT,
    bukti_gambar  VARCHAR(255),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- INDEX (mempercepat query yang sering dipakai)
-- ---------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_kehadiran_tanggal   ON kehadiran(tanggal);
CREATE INDEX IF NOT EXISTS idx_pembayaran_periode  ON pembayaran(periode);
CREATE INDEX IF NOT EXISTS idx_berita_status       ON berita(status);
CREATE INDEX IF NOT EXISTS idx_notifikasi_user     ON notifikasi(user_id);
CREATE INDEX IF NOT EXISTS idx_notifikasi_status   ON notifikasi(status);
CREATE INDEX IF NOT EXISTS idx_panen_tanaman       ON panen(id_tanaman);
CREATE INDEX IF NOT EXISTS idx_tanaman_lahan       ON tanaman(lahan_id);
CREATE INDEX IF NOT EXISTS idx_transaksi_tanggal   ON transaksi_konsumen(tanggal);

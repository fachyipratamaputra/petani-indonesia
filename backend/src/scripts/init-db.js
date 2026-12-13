// =====================================================================
//  npm run db:init
//  1) membuat database (jika belum ada)   2) menjalankan database/schema.sql
// =====================================================================
require('dotenv').config({ quiet: true });
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

const dbName = process.env.DB_NAME || 'pertanian_db';
const useSsl = String(process.env.DB_SSL || '').toLowerCase() === 'true';
const ssl = useSsl ? { rejectUnauthorized: false } : undefined;

const base = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
  ssl,
};

async function main() {
  const schema = fs.readFileSync(path.join(__dirname, '..', '..', 'database', 'schema.sql'), 'utf8');

  if (process.env.DATABASE_URL) {
    // Hosting (Supabase/Neon/Railway): database sudah dibuat, tinggal pasang tabel
    const c = new Client({ connectionString: process.env.DATABASE_URL, ssl });
    await c.connect();
    await c.query(schema);
    await c.end();
    console.log('✅ Tabel berhasil dibuat (DATABASE_URL).');
    return;
  }

  if (!/^[A-Za-z0-9_]+$/.test(dbName)) throw new Error('DB_NAME hanya boleh huruf, angka, dan underscore.');

  // 1) buat database bila belum ada (konek dulu ke database bawaan "postgres")
  const admin = new Client({ ...base, database: 'postgres' });
  await admin.connect();
  const exists = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
  if (!exists.rows.length) {
    await admin.query(`CREATE DATABASE "${dbName}"`);
    console.log(`✅ Database "${dbName}" dibuat.`);
  } else {
    console.log(`ℹ️  Database "${dbName}" sudah ada.`);
  }
  await admin.end();

  // 2) pasang tabel
  const db = new Client({ ...base, database: dbName });
  await db.connect();
  await db.query(schema);
  await db.end();
  console.log('✅ Semua tabel berhasil dibuat / sudah up-to-date.');
}

main().catch((err) => {
  console.error('❌ Gagal inisialisasi database:', err.message);
  if (err.code === '28P01') console.error('   → Password PostgreSQL salah. Cek DB_PASSWORD di file .env');
  if (err.code === 'ECONNREFUSED') console.error('   → PostgreSQL belum berjalan / port salah. Cek service PostgreSQL & DB_PORT.');
  process.exit(1);
});

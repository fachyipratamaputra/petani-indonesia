// =====================================================================
//  KONEKSI POSTGRESQL  (inilah "penyambung" antara backend & database)
// =====================================================================
require('dotenv').config({ quiet: true });
const { Pool, types } = require('pg');

// Secara default pg mengembalikan NUMERIC & COUNT(bigint) sebagai STRING,
// yang bikin frontend salah hitung ("100" + "200" = "100200").
// Jadi kita ubah ke angka sungguhan.
types.setTypeParser(1700, (v) => (v === null ? null : parseFloat(v))); // NUMERIC
types.setTypeParser(20, (v) => (v === null ? null : parseInt(v, 10))); // BIGINT / COUNT
// DATE dikembalikan sebagai string 'YYYY-MM-DD' (bukan objek Date) supaya
// tidak bergeser sehari karena zona waktu.
types.setTypeParser(1082, (v) => v);

const useSsl = String(process.env.DB_SSL || '').toLowerCase() === 'true';

const config = process.env.DATABASE_URL
  ? { connectionString: process.env.DATABASE_URL }
  : {
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432', 10),
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME || 'pertanian_db',
    };

if (useSsl) config.ssl = { rejectUnauthorized: false };

const pool = new Pool({ ...config, max: 10, idleTimeoutMillis: 30000 });

pool.on('error', (err) => {
  console.error('❌ Error tak terduga pada koneksi PostgreSQL:', err.message);
});

// Helper pendek: query(sql, params)
const query = (text, params) => pool.query(text, params);

// Helper transaksi: await withTransaction(async (client) => { ... })
async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { pool, query, withTransaction };

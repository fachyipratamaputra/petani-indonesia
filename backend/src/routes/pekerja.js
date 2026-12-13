const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { query, withTransaction } = require('../db');
const { verifyToken, adminOnly } = require('../middleware/auth');
const { wrap, HttpError, toNull, num } = require('../utils/helpers');

router.use(verifyToken);

const SELECT = `
  SELECT pk.id, pk.user_id, u.nama, u.username, u.email,
         u.no_telepon, u.alamat, u.foto,
         pk.posisi, pk.status, pk.gaji, pk.bank, pk.no_rekening, pk.kegiatan,
         pk.lahan_id, l.nama AS lahan, pk.created_at
  FROM pekerja pk
  JOIN users u      ON u.id = pk.user_id
  LEFT JOIN lahan l ON l.id = pk.lahan_id
`;

// Frontend boleh kirim nama lahan ("A") atau id lahan -> jadikan id
async function resolveLahanId(client, lahan) {
  if (lahan === undefined || lahan === null || lahan === '') return null;
  if (/^\d+$/.test(String(lahan))) return Number(lahan);
  const r = await client.query('SELECT id FROM lahan WHERE LOWER(nama) = LOWER($1) LIMIT 1', [String(lahan).trim()]);
  return r.rows[0] ? r.rows[0].id : null;
}

// Frontend kirim `status: 'aktif'|'nonaktif'` ATAU `aktif: true|false`
function resolveStatus(body) {
  if (body.status === 'aktif' || body.status === 'nonaktif') return body.status;
  if (body.status === 'tidak') return 'nonaktif';
  if (typeof body.aktif === 'boolean') return body.aktif ? 'aktif' : 'nonaktif';
  return undefined;
}

// Buat username unik dari nama/email bila frontend tidak mengirimnya
async function uniqueUsername(client, base) {
  const clean = String(base).toLowerCase().replace(/[^a-z0-9._]/g, '').slice(0, 40) || 'user';
  let candidate = clean;
  for (let i = 1; i < 1000; i += 1) {
    const r = await client.query('SELECT 1 FROM users WHERE LOWER(username) = $1', [candidate]);
    if (!r.rows.length) return candidate;
    candidate = `${clean}${i}`;
  }
  return `${clean}${Date.now()}`;
}

router.get('/', adminOnly, wrap(async (req, res) => {
  const { rows } = await query(`${SELECT} ORDER BY pk.id`);
  res.json({ status: 'success', data: rows });
}));

router.get('/:id', wrap(async (req, res) => {
  const id = Number(req.params.id);
  if (req.user.role !== 'admin' && req.user.pekerjaId !== id) throw new HttpError(403, 'Akses ditolak.');
  const { rows } = await query(`${SELECT} WHERE pk.id = $1`, [id]);
  if (!rows[0]) throw new HttpError(404, 'Pekerja tidak ditemukan.');
  res.json({ status: 'success', data: rows[0] });
}));

// ---------------------------------------------------------------------
// POST /api/pekerja  -> membuat akun user + data pekerja sekaligus
// ---------------------------------------------------------------------
router.post('/', adminOnly, wrap(async (req, res) => {
  const b = req.body;
  if (!b.nama || !b.posisi || !b.email || !b.password) {
    throw new HttpError(400, 'Nama, posisi, email, dan password wajib diisi.');
  }
  if (String(b.password).length < 6) throw new HttpError(400, 'Password minimal 6 karakter.');

  const dup = await query('SELECT 1 FROM users WHERE LOWER(email) = LOWER($1)', [b.email]);
  if (dup.rows.length) throw new HttpError(409, 'Email sudah terdaftar.');
  if (b.username) {
    const d2 = await query('SELECT 1 FROM users WHERE LOWER(username) = LOWER($1)', [b.username]);
    if (d2.rows.length) throw new HttpError(409, 'Username sudah terdaftar.');
  }

  const hash = await bcrypt.hash(b.password, 10);

  const id = await withTransaction(async (client) => {
    const username = b.username
      ? String(b.username).trim()
      : await uniqueUsername(client, String(b.email).split('@')[0] || b.nama);
    const u = await client.query(
      `INSERT INTO users (nama, username, email, password, role, no_telepon, alamat)
       VALUES ($1,$2,$3,$4,'user',$5,$6) RETURNING id`,
      [b.nama.trim(), username, b.email.trim(), hash,
       toNull(b.no_telepon ?? b.telepon), toNull(b.alamat)]
    );
    const lahanId = await resolveLahanId(client, b.lahan ?? b.lahan_id);
    const p = await client.query(
      `INSERT INTO pekerja (user_id, posisi, lahan_id, kegiatan, bank, no_rekening, gaji, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
      [u.rows[0].id, b.posisi, lahanId, toNull(b.kegiatan), toNull(b.bank), toNull(b.no_rekening),
       num(b.gaji, 3500000), resolveStatus(b) || 'aktif']
    );
    return p.rows[0].id;
  });

  const { rows } = await query(`${SELECT} WHERE pk.id = $1`, [id]);
  res.status(201).json({ status: 'success', message: 'Pekerja berhasil ditambahkan.', data: rows[0] });
}));

// ---------------------------------------------------------------------
// PUT /api/pekerja/:id
// ---------------------------------------------------------------------
router.put('/:id', adminOnly, wrap(async (req, res) => {
  const id = Number(req.params.id);
  const b = req.body;

  const cur = await query('SELECT user_id FROM pekerja WHERE id = $1', [id]);
  if (!cur.rows[0]) throw new HttpError(404, 'Pekerja tidak ditemukan.');
  const userId = cur.rows[0].user_id;

  await withTransaction(async (client) => {
    // --- tabel users
    const us = []; const uv = [];
    const addU = (c, v) => { uv.push(v); us.push(`${c} = $${uv.length}`); };
    if (b.nama !== undefined) addU('nama', b.nama);
    if (b.username) addU('username', b.username);
    if (b.email !== undefined) addU('email', b.email);
    if (b.no_telepon !== undefined || b.telepon !== undefined) addU('no_telepon', toNull(b.no_telepon ?? b.telepon));
    if (b.alamat !== undefined) addU('alamat', toNull(b.alamat));
    if (b.password) {
      if (String(b.password).length < 6) throw new HttpError(400, 'Password minimal 6 karakter.');
      addU('password', await bcrypt.hash(b.password, 10));
    }
    if (us.length) {
      uv.push(userId);
      await client.query(`UPDATE users SET ${us.join(', ')} WHERE id = $${uv.length}`, uv);
    }

    // --- tabel pekerja
    const ps = []; const pv = [];
    const addP = (c, v) => { pv.push(v); ps.push(`${c} = $${pv.length}`); };
    if (b.posisi !== undefined) addP('posisi', b.posisi);
    if (b.lahan !== undefined || b.lahan_id !== undefined) addP('lahan_id', await resolveLahanId(client, b.lahan ?? b.lahan_id));
    if (b.kegiatan !== undefined) addP('kegiatan', toNull(b.kegiatan));
    if (b.bank !== undefined) addP('bank', toNull(b.bank));
    if (b.no_rekening !== undefined) addP('no_rekening', toNull(b.no_rekening));
    if (b.gaji !== undefined) addP('gaji', num(b.gaji, 0));
    const st = resolveStatus(b);
    if (st) addP('status', st);
    if (ps.length) {
      pv.push(id);
      await client.query(`UPDATE pekerja SET ${ps.join(', ')} WHERE id = $${pv.length}`, pv);
    }
  });

  const { rows } = await query(`${SELECT} WHERE pk.id = $1`, [id]);
  res.json({ status: 'success', message: 'Pekerja berhasil diupdate.', data: rows[0] });
}));

// Hapus pekerja = hapus akun user-nya (pekerja ikut terhapus lewat ON DELETE CASCADE)
router.delete('/:id', adminOnly, wrap(async (req, res) => {
  const id = Number(req.params.id);
  const cur = await query('SELECT user_id FROM pekerja WHERE id = $1', [id]);
  if (!cur.rows[0]) throw new HttpError(404, 'Pekerja tidak ditemukan.');
  await query('DELETE FROM users WHERE id = $1', [cur.rows[0].user_id]);
  res.json({ status: 'success', message: 'Pekerja berhasil dihapus.' });
}));

module.exports = router;

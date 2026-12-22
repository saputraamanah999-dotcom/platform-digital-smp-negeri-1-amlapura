// Penerima kiriman jumlah dari program jembatan Dapodik (scripts/sync_dapodik.py)
// di komputer sekolah. HANYA JUMLAH yang diterima — bukan data pribadi.
//
// POST /api/dapodik-sync
// Header: x-sync-secret = process.env.DAPODIK_SYNC_SECRET (acak & panjang)
// Body  : { semester, siswa_l, siswa_p, rombel, guru, tendik }
//
// Setup di Vercel: tambahkan environment variable DAPODIK_SYNC_SECRET, lalu
// set SYNC_SECRET di komputer sekolah dengan nilai yang sama. Token Dapodik
// TIDAK PERNAH masuk ke kode website (tetap di komputer sekolah, port 5774
// tidak dibuka ke internet).
import supabase from './db-client.js';
import { setCors, clean, fail, rateLimit } from './_lib/http.js';

const INT_FIELDS = ['siswa_l', 'siswa_p', 'rombel', 'guru', 'tendik'];

function validInt(v) {
  return Number.isInteger(v) && v > 0 && v < 10000;
}

export default async function handler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return fail(res, 405, 'Metode tidak diizinkan.');

  const secret = process.env.DAPODIK_SYNC_SECRET;
  if (!secret) return fail(res, 503, 'Sinkronisasi belum dikonfigurasi (DAPODIK_SYNC_SECRET kosong).');
  if (req.headers['x-sync-secret'] !== secret) return fail(res, 401, 'Ditolak: secret tidak cocok.');

  // Rate limit sederhana per source IP (jembatan hanya butuh 1x/15 menit).
  const ip = (req.headers['x-forwarded-for'] || '').toString().split(',')[0].trim() || 'unknown';
  if (!rateLimit(`dapodik-sync:${ip}`, 10, 3600000)) {
    return fail(res, 429, 'Terlalu banyak kiriman. Tunggu sebentar.');
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body;
  const okShape = body && typeof body.semester === 'string' && INT_FIELDS.every((k) => validInt(body[k]));
  if (!okShape) return fail(res, 400, 'Data tidak sah. Semua jumlah wajib bilangan bulat 1..9999 dan semester teks.');

  const row = {
    semester: clean(body.semester, 80).slice(0, 80),
    siswa_l: body.siswa_l,
    siswa_p: body.siswa_p,
    rombel: body.rombel,
    guru: body.guru,
    tendik: body.tendik,
    sumber: 'dapodik',
  };

  const { error } = await supabase.from('school_stats').insert(row);
  if (error) {
    console.error('dapodik-sync insert failed', error.message);
    return fail(res, 500, 'Gagal menyimpan kiriman.');
  }

  // Catat waktu sinkron terakhir (angka lama tetap tampil bila kiriman berhenti).
  await supabase
    .from('site_settings')
    .upsert({ key: 'school_sync_last', value: new Date().toISOString() }, { onConflict: 'key' });

  return res.status(200).json({ ok: true, saved: row });
}

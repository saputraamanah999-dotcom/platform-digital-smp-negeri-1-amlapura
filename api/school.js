// API Data Sekolah (Dapodik).
// GET  /api/school            — publik: profil, statistik aktif, riwayat singkat,
//                               sarana, indikator, dan status sinkron.
// PUT  /api/school            — admin (profile.manage): perbarui profil / pengaturan.
// POST /api/school            — admin (profile.manage): simpan statistik manual
//                               atau ubah saklar sumber angka (auto/manual).
//
// Urutan sumber angka: bila stats_mode = 'auto', baris school_stats terbaru
// dengan sumber 'dapodik' yang tampil; bila 'manual', baris terbaru apapun.
// Halaman publik punya fallback konstanta Dapodik sehingga tidak pernah kosong.
import supabase from './db-client.js';
import { getAuth, can } from './_lib/auth.js';
import { setCors, clean, writeAudit, fail } from './_lib/http.js';

const INT_FIELDS = ['siswa_l', 'siswa_p', 'rombel', 'guru', 'tendik'];
const PROFILE_FIELDS = ['nama', 'jenjang', 'status', 'akreditasi', 'kepala_sekolah', 'kepemilikan', 'sk_pendirian', 'sk_izin_operasional', 'alamat', 'telepon', 'email', 'whatsapp', 'foto_kepsek_url', 'listrik', 'internet', 'bosp'];
const NUM_PROFILE_FIELDS = ['lat', 'lng'];
const SETTINGS_KEYS = ['whatsapp', 'map_embed_url', 'school_stats_mode'];

function pickInt(v) {
  const n = parseInt(v, 10);
  return Number.isFinite(n) && n >= 0 && n < 100000 ? n : null;
}

async function getSetting(key) {
  const { data } = await supabase.from('site_settings').select('value').eq('key', key).maybeSingle();
  return data?.value ?? null;
}

async function setSetting(key, value) {
  await supabase.from('site_settings').upsert({ key, value }, { onConflict: 'key' });
}

async function activeStats() {
  const mode = (await getSetting('school_stats_mode')) || 'auto';
  // Baris terbaru per sumber
  const { data: rows } = await supabase
    .from('school_stats')
    .select('*')
    .order('dibuat_pada', { ascending: false })
    .limit(20);
  const list = rows || [];
  const latestDapodik = list.find((r) => r.sumber === 'dapodik') || null;
  const latestManual = list.find((r) => r.sumber === 'manual') || null;
  const latest = mode === 'manual' ? (latestManual || latestDapodik) : (latestDapodik || latestManual);
  return { mode, latest, history: list.slice(0, 10), latestDapodik, latestManual };
}

export default async function handler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const [profileRes, facRes, indRes, stats] = await Promise.all([
        supabase.from('school_profile').select('*').limit(1).maybeSingle(),
        supabase.from('school_facilities').select('*').order('urutan', { ascending: true }).limit(60),
        supabase.from('school_indicators').select('*').order('urutan', { ascending: true }).limit(30),
        activeStats(),
      ]);
      const dbReady = !!(profileRes.data || (facRes.data || []).length || (indRes.data || []).length || stats.latest);
      const syncLast = await getSetting('school_sync_last');
      return res.status(200).json({
        dbReady,
        profile: profileRes.data || null,
        stats: stats.latest,
        statsHistory: stats.history,
        statsMode: stats.mode,
        latestDapodik: stats.latestDapodik,
        latestManual: stats.latestManual,
        syncLast,
        facilities: facRes.data || [],
        indicators: indRes.data || [],
      });
    }

    // ===== Tulis: wajib login staf dengan izin profile.manage =====
    const ctx = await getAuth(req);
    if (!ctx || !ctx.active) return fail(res, 401, 'Masuk sebagai staf sekolah untuk mengubah data.');
    if (!can(ctx, 'profile.manage')) return fail(res, 403, 'Akses ditolak untuk Data Sekolah.');

    if (req.method === 'PUT') {
      const section = clean(req.body?.section, 30);
      if (section === 'profile') {
        const payload = {};
        for (const f of PROFILE_FIELDS) if (req.body[f] !== undefined) payload[f] = clean(req.body[f], 500);
        for (const f of NUM_PROFILE_FIELDS) {
          if (req.body[f] !== undefined && req.body[f] !== '') {
            const n = Number(req.body[f]);
            if (!Number.isFinite(n)) return fail(res, 400, `${f} harus berupa angka.`);
            payload[f] = n;
          }
        }
        if (!Object.keys(payload).length) return fail(res, 400, 'Tidak ada perubahan.');
        const { error } = await supabase.from('school_profile').upsert({ npsn: clean(req.body.npsn, 20) || '50102776', ...payload }, { onConflict: 'npsn' });
        if (error) return fail(res, 500, 'Gagal menyimpan profil: ' + error.message);
        // WhatsApp & koordinat juga disalin ke site_settings agar dipakai footer/kontak.
        if (payload.whatsapp !== undefined) await setSetting('whatsapp', payload.whatsapp || '');
        await writeAudit(supabase, ctx, 'update', 'school_profile', payload.npsn || null, { fields: Object.keys(payload) });
        return res.status(200).json({ ok: true, saved: 'profile' });
      }
      if (section === 'settings') {
        const payload = {};
        for (const k of SETTINGS_KEYS) if (req.body[k] !== undefined) payload[k] = clean(req.body[k], 400);
        for (const [k, v] of Object.entries(payload)) await setSetting(k, v);
        await writeAudit(supabase, ctx, 'update', 'site_settings', 'school', payload);
        return res.status(200).json({ ok: true, saved: 'settings' });
      }
      return fail(res, 400, 'Bagian tidak dikenal.');
    }

    if (req.method === 'POST') {
      const action = clean(req.body?.action, 30);
      if (action === 'stats') {
        const payload = { semester: clean(req.body?.semester, 80) || 'Ganjil 2026/2027', sumber: 'manual' };
        for (const f of INT_FIELDS) {
          const n = pickInt(req.body?.[f]);
          if (n === null) return fail(res, 400, `Nilai ${f} wajib angka bulat >= 0.`);
          payload[f] = n;
        }
        const { error } = await supabase.from('school_stats').insert(payload);
        if (error) return fail(res, 500, 'Gagal menyimpan statistik: ' + error.message);
        await writeAudit(supabase, ctx, 'create', 'school_stats', null, payload);
        return res.status(200).json({ ok: true, saved: 'stats' });
      }
      if (action === 'stats_mode') {
        const mode = req.body?.mode === 'manual' ? 'manual' : 'auto';
        await setSetting('school_stats_mode', mode);
        await writeAudit(supabase, ctx, 'update', 'school_stats_mode', null, { mode });
        return res.status(200).json({ ok: true, mode });
      }
      if (action === 'indicators_bulk') {
        const rows = Array.isArray(req.body?.rows) ? req.body.rows.slice(0, 30) : [];
        const cleanRows = rows
          .filter((r) => r && clean(r.nama, 60))
          .map((r, i) => ({
            nama: clean(r.nama, 60),
            kelengkapan: Math.max(0, Math.min(100, Number(r.kelengkapan) || 0)),
            validitas: Math.max(0, Math.min(100, Number(r.validitas) || 0)),
            mutakhir: Math.max(0, Math.min(100, Number(r.mutakhir) || 0)),
            urutan: i + 1,
          }));
        const { error } = await supabase.from('school_indicators').upsert(cleanRows, { onConflict: 'nama' });
        if (error) return fail(res, 500, 'Gagal menyimpan indikator: ' + error.message);
        await writeAudit(supabase, ctx, 'update', 'school_indicators', 'bulk', { count: cleanRows.length });
        return res.status(200).json({ ok: true, count: cleanRows.length });
      }
      return fail(res, 400, 'Aksi tidak dikenal.');
    }

    return fail(res, 405, 'Metode tidak diizinkan.');
  } catch (e) {
    console.error('school api error', e?.message);
    return fail(res, 500, 'Terjadi kendala pada server. Coba lagi.');
  }
}

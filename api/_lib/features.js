// ============================================================================
// features.js — Endpoint fitur publik baru (Rilis 5.0) yang berjalan lewat
// gateway api/[[...path]].js agar jumlah Vercel Function tetap 12 (Hobby).
//
// Endpoint: /api/reviews · /api/polls · /api/comments · /api/reactions ·
//           /api/lost-items · /api/alumni · /api/push · /api/completeness
//
// Aturan Prompt Induk:
//   · Batas per perangkat/IP (satu ulasan & satu suara per HP, bisa diedit)
//   · Moderasi + filter kata kasar (komentar), klaim barang lewat admin
//   · Kontak pelapor TIDAK tampil publik
//   · RLS default-deny: semua akses lewat kunci rahasia di server
// ============================================================================
import supabase from '../db-client.js';
import { getAuth, can } from './auth.js';
import { setCors, clean, getIp, rateLimit, writeAudit, fail } from './http.js';
import { broadcastChange } from './broadcast.js';
import { createHash } from 'node:crypto';

const sha = (v) => createHash('sha256').update(String(v || '')).digest('hex');

/** Hash perangkat/IP: tidak menyimpan alamat mentah. ip_slot = potongan pendek. */
function fingerprints(req, providedDevice) {
  const ip = getIp(req);
  const ip_hash = sha('ip:' + ip);
  const ip_slot = ip_hash.slice(0, 12);
  const device_hash = clean(providedDevice, 64) ? sha('dev:' + clean(providedDevice, 64)) : null;
  return { ip, ip_hash, ip_slot, device_hash };
}

/** Filter kata kasar sederhana (id + en). Mengembalikan true bila terdeteksi. */
const PROFANITY = ['anjing','bangsat','babi','tai ','sialan','kampret','tolol','goblok','bodoh','idiot','bego','dongo','ngentot','memek','kontol','asu','keparat','brengsek','setan','fuck','shit','bitch','damn'];
export const hasProfanity = (text) => {
  const t = ' ' + String(text || '').toLowerCase() + ' ';
  return PROFANITY.some((w) => t.includes(' ' + w.trim() + ' ') || t.includes(' ' + w.trim() + ',') || t.includes(' ' + w.trim() + '.'));
};

/* ============================== ULASAN & BINTANG ========================== */
export async function reviewsHandler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method === 'GET') {
      const limit = Math.min(48, Math.max(1, parseInt(req.query.limit || '24', 10) || 24));
      const scope = req.query.scope || '';
      const { data } = await supabase
        .from('site_reviews')
        .select('id,name,role_label,rating,comment,created_at,updated_at')
        .eq('status', 'published')
        .order('created_at', { ascending: false })
        .limit(limit);
      const { data: statsRows } = await supabase
        .from('site_reviews')
        .select('rating', { count: 'exact' })
        .eq('status', 'published');
      const ratings = (statsRows || []).map((r) => r.rating || 0);
      const avg = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 0;
      const buckets = [5, 4, 3, 2, 1].map((n) => ({ n, count: ratings.filter((r) => r === n).length }));
      if (scope === 'admin') {
        const ctx = await getAuth(req);
        if (!ctx) return fail(res, 401, 'Silakan masuk terlebih dahulu.');
        if (!can(ctx, 'services_queue.manage')) return fail(res, 403, 'Akses ditolak.');
        const { data: all } = await supabase.from('site_reviews').select('*').order('created_at', { ascending: false }).limit(500);
        return res.status(200).json({ data: all || [], stats: { count: ratings.length, average: Number(avg.toFixed(2)), buckets }, scope: 'admin' });
      }
      return res.status(200).json({ data: data || [], stats: { count: ratings.length, average: Number(avg.toFixed(2)), buckets } });
    }

    if (req.method === 'POST') {
      const fp = fingerprints(req, req.body?.device_hash);
      if (!rateLimit(`reviews:${fp.ip_hash}`, 3, 3600000)) return fail(res, 429, 'Terlalu banyak percobaan. Coba lagi nanti.');
      const name = clean(req.body?.name, 60);
      const role_label = clean(req.body?.role_label, 60);
      const comment = clean(req.body?.comment, 1000);
      const rating = parseInt(req.body?.rating, 10);
      if (!name || name.length < 2) return fail(res, 400, 'Nama wajib diisi.');
      if (!Number.isFinite(rating) || rating < 1 || rating > 5) return fail(res, 400, 'Bintang harus 1–5.');
      if (!comment || comment.length < 5) return fail(res, 400, 'Ulasan minimal 5 karakter.');
      // Satu ulasan per perangkat: jika perangkat ini sudah pernah memberi,
      // ulasannya DIEDIT (bukan tambah baru) dan kembali masuk antrean moderasi.
      if (fp.device_hash) {
        const { data: existing } = await supabase
          .from('site_reviews').select('id').eq('device_hash', fp.device_hash).maybeSingle();
        if (existing?.id) {
          const { error } = await supabase.from('site_reviews').update({
            name, role_label, rating, comment, status: 'pending', ip_hash: fp.ip_hash, ip_slot: fp.ip_slot, updated_at: new Date().toISOString(),
          }).eq('id', existing.id);
          if (error) throw error;
          await writeAudit(supabase, null, 'review.edit', 'site_reviews', existing.id, { rating });
          broadcastChange('site_reviews', existing.id);
          return res.status(200).json({ ok: true, edited: true, message: 'Ulasan Anda berhasil diperbarui dan menunggu moderasi ulang.' });
        }
      }
      // Batas per IP: maksimal 2 ulasan per slot IP dalam 7 hari (anti spam).
      const { count: ipCount } = await supabase
        .from('site_reviews').select('id', { count: 'exact', head: true })
        .eq('ip_hash', fp.ip_hash).gte('created_at', new Date(Date.now() - 7 * 86400000).toISOString());
      if ((ipCount || 0) >= 2) return fail(res, 429, 'Perangkat dari jaringan ini sudah memberi ulasan. Ulasan sebelumnya bisa diedit.');
      const { data: created, error } = await supabase.from('site_reviews').insert({
        name, role_label, rating, comment, status: 'pending', ip_hash: fp.ip_hash, ip_slot: fp.ip_slot, device_hash: fp.device_hash,
      }).select('id').single();
      if (error) throw error;
      await writeAudit(supabase, null, 'review.submit', 'site_reviews', created?.id, { rating });
      broadcastChange('site_reviews', created?.id);
      return res.status(201).json({ ok: true, id: created?.id, message: 'Terima kasih! Ulasan Anda menunggu moderasi.' });
    }
    return fail(res, 405, 'Metode tidak diizinkan.');
  } catch (err) {
    console.error('reviews API error:', err);
    return res.status(500).json({ error: err.message || 'Terjadi kesalahan pada server.' });
  }
}

/* ============================== JAJAK PENDAPAT ============================ */
async function pollSnapshot(pollId, deviceHash) {
  const { data: poll } = await supabase.from('polls').select('*').eq('id', pollId).maybeSingle();
  if (!poll) return null;
  const [{ data: options }, { data: votes }] = await Promise.all([
    supabase.from('poll_options').select('id,label,sort_order').eq('poll_id', pollId).order('sort_order'),
    supabase.from('poll_votes').select('option_id,device_hash').eq('poll_id', pollId),
  ]);
  const counts = {};
  for (const v of votes || []) counts[v.option_id] = (counts[v.option_id] || 0) + 1;
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  return {
    poll: { id: poll.id, question: poll.question, description: poll.description, status: poll.status, end_date: poll.end_date },
    options: (options || []).map((o) => ({ id: o.id, label: o.label, votes: counts[o.id] || 0, percent: total ? Math.round(((counts[o.id] || 0) / total) * 100) : 0 })),
    total,
    hasVoted: deviceHash ? (votes || []).some((v) => v.device_hash === deviceHash) : false,
  };
}

export async function pollsHandler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    const fp = fingerprints(req, req.method === 'POST' ? req.body?.device_hash : req.query.device_hash);
    if (req.method === 'GET') {
      const { data: poll } = await supabase
        .from('polls').select('id')
        .eq('status', 'open').eq('is_published', true)
        .or(`end_date.is.null,end_date.gte.${new Date().toISOString().slice(0, 10)}`)
        .order('created_at', { ascending: false }).limit(1).maybeSingle();
      const active = poll ? await pollSnapshot(poll.id, fp.device_hash) : null;
      const { data: closed } = await supabase
        .from('polls').select('id,question,description,status,updated_at')
        .eq('status', 'closed').eq('is_published', true)
        .order('updated_at', { ascending: false }).limit(5);
      return res.status(200).json({ active, closed: closed || [] });
    }
    if (req.method === 'POST') {
      const action = req.body?.action || 'vote';
      if (action === 'vote') {
        if (!rateLimit(`polls:${fp.ip_hash}`, 10, 60000)) return fail(res, 429, 'Terlalu banyak percobaan.');
        const pollId = parseInt(req.body?.poll_id, 10);
        const optionId = parseInt(req.body?.option_id, 10);
        if (!fp.device_hash) return fail(res, 400, 'Perangkat tidak dikenali. Aktifkan cookie/localStorage lalu coba lagi.');
        const { data: poll } = await supabase.from('polls').select('id,status,end_date').eq('id', pollId).maybeSingle();
        if (!poll || poll.status !== 'open') return fail(res, 409, 'Jajak pendapat sudah ditutup.');
        if (poll.end_date && String(poll.end_date) < new Date().toISOString().slice(0, 10)) return fail(res, 409, 'Periode jajak pendapat sudah berakhir.');
        const { count } = await supabase.from('poll_votes').select('id', { count: 'exact', head: true }).eq('poll_id', pollId).eq('device_hash', fp.device_hash);
        if ((count || 0) > 0) {
          const snap = await pollSnapshot(pollId, fp.device_hash);
          return res.status(200).json({ ok: true, already: true, ...snap });
        }
        const { data: opt } = await supabase.from('poll_options').select('id').eq('id', optionId).eq('poll_id', pollId).maybeSingle();
        if (!opt) return fail(res, 400, 'Pilihan tidak valid.');
        await supabase.from('poll_votes').insert({ poll_id: pollId, option_id: optionId, device_hash: fp.device_hash, ip_hash: fp.ip_hash, ip_slot: fp.ip_slot });
        const snap = await pollSnapshot(pollId, fp.device_hash);
        return res.status(201).json({ ok: true, ...snap });
      }
      // Aksi admin: kelola jajak pendapat lewat Admin → Layanan (bukan lewat sini).
      return fail(res, 400, 'Aksi tidak dikenal.');
    }
    return fail(res, 405, 'Metode tidak diizinkan.');
  } catch (err) {
    console.error('polls API error:', err);
    return res.status(500).json({ error: err.message || 'Terjadi kesalahan pada server.' });
  }
}

/* ============================ KOMENTAR BERITA ============================= */
export async function commentsHandler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method === 'GET') {
      const newsId = parseInt(req.query.news_id, 10);
      if (!Number.isFinite(newsId)) return fail(res, 400, 'news_id wajib.');
      const { data, count } = await supabase
        .from('comments')
        .select('id,author_name,body,created_at', { count: 'exact' })
        .eq('news_id', newsId).eq('status', 'published')
        .order('created_at', { ascending: true }).limit(100);
      return res.status(200).json({ data: data || [], total: count || 0 });
    }
    if (req.method === 'POST') {
      const fp = fingerprints(req, req.body?.device_hash);
      if (!rateLimit(`comments:${fp.ip_hash}`, 5, 600000)) return fail(res, 429, 'Terlalu banyak komentar. Tunggu beberapa menit.');
      const newsId = parseInt(req.body?.news_id, 10);
      const author_name = clean(req.body?.author_name, 60);
      const body = clean(req.body?.body, 1200);
      if (!Number.isFinite(newsId)) return fail(res, 400, 'news_id wajib.');
      if (!author_name || author_name.length < 2) return fail(res, 400, 'Nama wajib diisi.');
      if (!body || body.length < 2) return fail(res, 400, 'Komentar minimal 2 karakter.');
      const { data: news } = await supabase.from('news').select('id,status').eq('id', newsId).maybeSingle();
      if (!news) return fail(res, 404, 'Berita tidak ditemukan.');
      const flagged = hasProfanity(body);
      const { error } = await supabase.from('comments').insert({
        news_id: newsId, author_name, body, status: 'pending', ip_hash: fp.ip_hash, device_hash: fp.device_hash, flagged_count: flagged ? 1 : 0,
      });
      if (error) throw error;
      return res.status(201).json({ ok: true, message: 'Komentar terkirim dan menunggu moderasi. Terima kasih!' });
    }
    return fail(res, 405, 'Metode tidak diizinkan.');
  } catch (err) {
    console.error('comments API error:', err);
    return res.status(500).json({ error: err.message || 'Terjadi kesalahan pada server.' });
  }
}

/* ============================== REAKSI MADING ============================= */
async function reactionCounts(workId, deviceHash) {
  const { data } = await supabase.from('reactions').select('kind,device_hash').eq('work_id', workId);
  const counts = {};
  for (const r of data || []) counts[r.kind] = (counts[r.kind] || 0) + 1;
  const active = {};
  for (const r of data || []) if (deviceHash && r.device_hash === deviceHash) active[r.kind] = true;
  return { counts, active };
}

export async function reactionsHandler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    const fp = fingerprints(req, req.method === 'POST' ? req.body?.device_hash : req.query.device_hash);
    if (req.method === 'GET') {
      const workId = parseInt(req.query.work_id, 10);
      if (!Number.isFinite(workId)) return fail(res, 400, 'work_id wajib.');
      const { counts, active } = await reactionCounts(workId, fp.device_hash);
      return res.status(200).json({ counts, active });
    }
    if (req.method === 'POST') {
      if (!rateLimit(`reactions:${fp.ip_hash}`, 60, 60000)) return fail(res, 429, 'Terlalu banyak reaksi.');
      const workId = parseInt(req.body?.work_id, 10);
      const kind = String(req.body?.kind || '');
      if (!Number.isFinite(workId)) return fail(res, 400, 'work_id wajib.');
      if (!['like', 'clap', 'wow', 'inspired'].includes(kind)) return fail(res, 400, 'Reaksi tidak dikenal.');
      if (!fp.device_hash) return fail(res, 400, 'Perangkat tidak dikenali.');
      const { data: existing } = await supabase
        .from('reactions').select('id').eq('work_id', workId).eq('kind', kind).eq('device_hash', fp.device_hash).maybeSingle();
      if (existing?.id) {
        await supabase.from('reactions').delete().eq('id', existing.id);
        const { counts, active } = await reactionCounts(workId, fp.device_hash);
        return res.status(200).json({ ok: true, toggled: 'off', counts, active });
      }
      await supabase.from('reactions').insert({ work_id: workId, kind, device_hash: fp.device_hash });
      const { counts, active } = await reactionCounts(workId, fp.device_hash);
      return res.status(201).json({ ok: true, toggled: 'on', counts, active });
    }
    return fail(res, 405, 'Metode tidak diizinkan.');
  } catch (err) {
    console.error('reactions API error:', err);
    return res.status(500).json({ error: err.message || 'Terjadi kesalahan pada server.' });
  }
}

/* =========================== BARANG HILANG & TEMUAN ======================== */
export async function lostItemsHandler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method === 'GET') {
      const status = clean(req.query.status, 12);
      const limit = Math.min(48, Math.max(1, parseInt(req.query.limit || '24', 10) || 24));
      let q = supabase.from('lost_items')
        .select('id,title,description,photo_url,location,status,item_date,created_at')
        .eq('is_published', true)
        .in('status', status && ['lost', 'found', 'returned'].includes(status) ? [status] : ['lost', 'found'])
        .order('created_at', { ascending: false }).limit(limit);
      const { data } = await q;
      // Kontak pelapor tidak pernah tampil publik (aturan privasi).
      return res.status(200).json({ data: data || [] });
    }
    if (req.method === 'POST') {
      const fp = fingerprints(req, req.body?.device_hash);
      if (!rateLimit(`lost:${fp.ip_hash}`, 3, 86400000)) return fail(res, 429, 'Batas laporan harian tercapai.');
      const title = clean(req.body?.title, 120);
      const status = ['lost', 'found'].includes(req.body?.status) ? req.body.status : 'lost';
      if (!title || title.length < 3) return fail(res, 400, 'Judul barang wajib diisi.');
      const row = {
        title,
        description: clean(req.body?.description, 1500),
        photo_url: clean(req.body?.photo_url, 400),
        location: clean(req.body?.location, 120),
        status,
        item_date: /^\d{4}-\d{2}-\d{2}$/.test(String(req.body?.item_date)) ? req.body.item_date : null,
        reporter_name: clean(req.body?.reporter_name, 60),
        reporter_contact: clean(req.body?.reporter_contact, 60),
        is_published: true,
      };
      const { data: created, error } = await supabase.from('lost_items').insert(row).select('id').single();
      if (error) throw error;
      await writeAudit(supabase, null, 'lost_item.report', 'lost_items', created?.id, { status });
      broadcastChange('lost_items', created?.id);
      return res.status(201).json({ ok: true, message: 'Laporan terkirim. Hubungi ruang Tata Usaha untuk pengambilan/penyerahan barang.' });
    }
    return fail(res, 405, 'Metode tidak diizinkan.');
  } catch (err) {
    console.error('lost-items API error:', err);
    return res.status(500).json({ error: err.message || 'Terjadi kesalahan pada server.' });
  }
}

/* ============================== DIREKTORI ALUMNI ========================== */
export async function alumniHandler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method === 'GET') {
      const year = clean(req.query.year, 9);
      const limit = Math.min(60, Math.max(1, parseInt(req.query.limit || '36', 10) || 36));
      let q = supabase.from('alumni')
        .select('id,full_name,graduation_year,class_name,education,occupation,photo_url,story')
        .eq('status', 'verified').eq('is_public', true)
        .order('graduation_year', { ascending: false }).limit(limit);
      if (year) q = q.eq('graduation_year', year);
      const { data } = await q;
      // Email/telepon alumni tidak tampil publik.
      const { data: years } = await supabase.from('alumni').select('graduation_year').eq('status', 'verified').eq('is_public', true);
      const yearList = [...new Set((years || []).map((y) => y.graduation_year).filter(Boolean))].sort().reverse();
      return res.status(200).json({ data: data || [], years: yearList });
    }
    if (req.method === 'POST') {
      const fp = fingerprints(req, req.body?.device_hash);
      if (!rateLimit(`alumni:${fp.ip_hash}`, 3, 86400000)) return fail(res, 429, 'Batas pendaftaran harian tercapai.');
      const full_name = clean(req.body?.full_name, 80);
      if (!full_name || full_name.length < 3) return fail(res, 400, 'Nama lengkap wajib diisi.');
      if (!req.body?.consent) return fail(res, 400, 'Persetujuan tampil publik wajib dicentang.');
      const row = {
        full_name,
        graduation_year: clean(req.body?.graduation_year, 9),
        class_name: clean(req.body?.class_name, 20),
        education: clean(req.body?.education, 120),
        occupation: clean(req.body?.occupation, 120),
        email: clean(req.body?.email, 80),
        phone: clean(req.body?.phone, 30),
        photo_url: clean(req.body?.photo_url, 400),
        story: clean(req.body?.story, 1500),
        status: 'pending',
        consent: true,
        is_public: true,
      };
      const { data: created, error } = await supabase.from('alumni').insert(row).select('id').single();
      if (error) throw error;
      await writeAudit(supabase, null, 'alumni.register', 'alumni', created?.id, null);
      broadcastChange('alumni', created?.id);
      return res.status(201).json({ ok: true, message: 'Pendaftaran terkirim. Data tampil setelah diverifikasi sekolah.' });
    }
    return fail(res, 405, 'Metode tidak diizinkan.');
  } catch (err) {
    console.error('alumni API error:', err);
    return res.status(500).json({ error: err.message || 'Terjadi kesalahan pada server.' });
  }
}

/* ============================ LANGGANAN PUSH/PWA ========================== */
export async function pushHandler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method === 'POST') {
      const fp = fingerprints(req, req.body?.device_hash);
      if (!rateLimit(`push:${fp.ip_hash}`, 10, 600000)) return fail(res, 429, 'Terlalu banyak permintaan.');
      const endpoint = clean(req.body?.endpoint, 600);
      if (!endpoint || !/^https:\/\//.test(endpoint)) return fail(res, 400, 'Endpoint push tidak valid.');
      const keys = req.body?.keys && typeof req.body.keys === 'object' ? { p256dh: String(req.body.keys.p256dh || '').slice(0, 400), auth: String(req.body.keys.auth || '').slice(0, 400) } : null;
      const { error } = await supabase.from('push_subscriptions').upsert(
        { endpoint, keys, user_agent: clean(req.headers['user-agent'], 200), device_hash: fp.device_hash, updated_at: new Date().toISOString() },
        { onConflict: 'endpoint' }
      );
      if (error) throw error;
      return res.status(201).json({ ok: true });
    }
    if (req.method === 'DELETE') {
      const endpoint = clean(req.body?.endpoint, 600);
      if (!endpoint) return fail(res, 400, 'Endpoint wajib.');
      await supabase.from('push_subscriptions').delete().eq('endpoint', endpoint);
      return res.status(200).json({ ok: true });
    }
    return fail(res, 405, 'Metode tidak diizinkan.');
  } catch (err) {
    console.error('push API error:', err);
    return res.status(500).json({ error: err.message || 'Terjadi kesalahan pada server.' });
  }
}

/* ========================= DASBOR KELENGKAPAN DATA ======================== */
export async function completenessHandler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    const ctx = await getAuth(req);
    if (!ctx) return fail(res, 401, 'Silakan masuk terlebih dahulu.');
    if (!can(ctx, ['dashboard.view', 'settings.manage'])) return fail(res, 403, 'Akses ditolak.');
    const one = async (table, col = 'id', { filters = [], gte = null } = {}) => {
      let q = supabase.from(table).select(col, { count: 'exact', head: true });
      for (const [k, v] of filters) q = q.eq(k, v);
      if (gte) q = q.gte(gte.col, gte.val);
      const { count } = await q;
      return count || 0;
    };
    const today = new Date().toISOString();
    const year = new Date().toISOString().slice(0, 10);
    const modules = await Promise.all([
      one('news', 'id', { filters: [['status', 'published']] }),
      one('announcements', 'id', { filters: [['status', 'published']] }),
      one('agendas', 'id', { filters: [['is_published', true]], gte: { col: 'start_at', val: today } }),
      one('galleries', 'id', { filters: [['is_published', true]] }),
      one('gallery_items', 'id'),
      one('documents', 'id', { filters: [['is_published', true]] }),
      one('teachers', 'id', { filters: [['is_published', true]] }),
      one('programs', 'id', { filters: [['is_published', true]] }),
      one('achievements', 'id', { filters: [['is_published', true]] }),
      one('students', 'id'),
      one('books', 'id', { filters: [['is_published', true]] }),
      one('hero_slides', 'id', { filters: [['is_published', true]] }),
      one('hero_slides', 'id', { filters: [['is_published', true]] }),
      one('facilities', 'id', { filters: [['is_published', true]] }),
      one('pages', 'id', { filters: [['is_published', true]] }),
      one('site_settings', 'value', { filters: [['key', 'instagram']] }),
    ]);
    const rows = [
      { label: 'Berita terbit', count: modules[0], href: '/admin/cms/news', min: 1 },
      { label: 'Pengumuman aktif', count: modules[1], href: '/admin/cms/announcements', min: 1 },
      { label: 'Agenda mendatang', count: modules[2], href: '/admin/cms/agendas', min: 1 },
      { label: 'Galeri', count: modules[3], href: '/admin/cms/galleries', min: 1 },
      { label: 'Foto galeri', count: modules[4], href: '/admin/cms/gallery-items', min: 1 },
      { label: 'Dokumen unduhan', count: modules[5], href: '/admin/cms/documents', min: 1 },
      { label: 'Guru & tendik tampil', count: modules[6], href: '/admin/people', min: 1 },
      { label: 'Program & ekskul', count: modules[7], href: '/admin/cms/profile', min: 1 },
      { label: 'Prestasi', count: modules[8], href: '/admin/cms/profile', min: 0 },
      { label: 'Data siswa', count: modules[9], href: '/admin/academics/students', min: 1 },
      { label: 'Katalog buku', count: modules[10], href: '/admin/library/books', min: 1 },
      { label: 'Slide beranda', count: modules[11], href: '/admin/cms/hero-slides', min: 1 },
      { label: 'Slide beranda dgn foto', count: modules[12], href: '/admin/cms/hero-slides', min: 1 },
      { label: 'Fasilitas tampil', count: modules[13], href: '/admin/cms/profile', min: 1 },
      { label: 'Halaman CMS tampil', count: modules[14], href: '/admin/cms/pages', min: 1 },
      { label: 'Tautan Instagram terisi', count: modules[15], href: '/admin/brand', min: 0 },
    ].map((r) => ({ ...r, ok: r.count >= r.min }));
    const missing = rows.filter((r) => !r.ok);
    return res.status(200).json({ data: rows, missing_count: missing.length, generated_at: today, year });
  } catch (err) {
    console.error('completeness API error:', err);
    return res.status(500).json({ error: err.message || 'Terjadi kesalahan pada server.' });
  }
}

// Gateway API terpadu (Rilis 4.2.1) — menggabungkan 6 endpoint kecil menjadi
// SATU Vercel Function agar lolos batas 12 function per deployment (Hobby):
// sebelumnya folder api/ berisi 17 function sehingga SEMUA deployment gagal
// dengan error exceeded_serverless_functions_per_deployment.
//
// File function spesifik (admin, content, upload, public-forms, portal, users,
// cases, osis, school, dapodik-sync, db-client) menang atas catch-all ini,
// sehingga path lama tidak berubah sama sekali:
//   /api/me · /api/notifications · /api/search · /api/sitemap ·
//   /api/analytics · /api/db-wake
import supabase from './db-client.js';
import { triggerRestore } from './_lib/db-wake.js';
import { getAuth, can, ALL_ROLES } from './_lib/auth.js';
import { setCors, clean, parseUA, getIp, rateLimit, writeAudit, fail } from './_lib/http.js';
import { reviewsHandler, pollsHandler, commentsHandler, reactionsHandler, lostItemsHandler, alumniHandler, pushHandler, completenessHandler } from './_lib/features.js';

/* --------------------------------- db-wake -------------------------------- */
function dbWakeHandler(req, res) {
  setCors(res);
  triggerRestore();
  return res.status(200).json({ ok: true, message: 'Sinyal pemulihan database terkirim.' });
}

/* ----------------------------------- me ----------------------------------- */
async function meHandler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    const ctx = await getAuth(req);
    if (!ctx) return res.status(200).json({ user: null });
    if (req.method === 'POST') {
      const action = req.body?.action;
      if (action === 'login') await writeAudit(supabase, ctx, 'auth.login', 'auth', ctx.user.id, { email: ctx.user.email });
      if (action === 'logout') await writeAudit(supabase, ctx, 'auth.logout', 'auth', ctx.user.id, { email: ctx.user.email });
      return res.status(200).json({ ok: true });
    }
    const { count } = await supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', ctx.user.id)
      .eq('is_read', false);
    return res.status(200).json({
      user: ctx.user,
      profile: ctx.profile,
      roles: ctx.roles,
      permissions: ctx.permissions,
      isStaff: ctx.isStaff,
      active: ctx.active,
      unread: count || 0,
    });
  } catch (err) {
    console.error('me API error:', err);
    return res.status(500).json({ error: err.message || 'Terjadi kesalahan pada server.' });
  }
}

/* ------------------------------ notifications ------------------------------ */
async function notificationsHandler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    const ctx = await getAuth(req);
    if (!ctx) return fail(res, 401, 'Silakan masuk terlebih dahulu.');
    if (!ctx.active) return fail(res, 403, 'Akun Anda dinonaktifkan.');

    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', ctx.user.id)
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return res.status(200).json({ data: data || [], unread: (data || []).filter((n) => !n.is_read).length });
    }

    if (req.method === 'POST') {
      const action = req.body?.action;
      if (action === 'read') {
        if (req.body.id) await supabase.from('notifications').update({ is_read: true }).eq('id', req.body.id).eq('user_id', ctx.user.id);
        return res.status(200).json({ ok: true });
      }
      if (action === 'read-all') {
        await supabase.from('notifications').update({ is_read: true }).eq('user_id', ctx.user.id).eq('is_read', false);
        return res.status(200).json({ ok: true });
      }
      if (action === 'broadcast') {
        if (!can(ctx, ['users.manage', 'settings.manage'])) return fail(res, 403, 'Akses ditolak.');
        const title = clean(req.body.title, 160);
        const message = clean(req.body.message, 1000);
        const link = clean(req.body.link, 200) || null;
        const target = req.body.target_role === 'all' ? 'all' : clean(req.body.target_role, 40);
        if (!title || !message) return fail(res, 400, 'Judul dan pesan wajib diisi.');
        if (target !== 'all' && !ALL_ROLES.includes(target)) return fail(res, 400, 'Target role tidak valid.');
        let userIds = [];
        if (target === 'all') {
          const { data } = await supabase.from('profiles').select('id').eq('is_active', true).limit(1000);
          userIds = (data || []).map((u) => u.id);
        } else {
          const { data } = await supabase.from('user_roles').select('user_id').eq('role', target).limit(1000);
          userIds = [...new Set((data || []).map((u) => u.user_id))];
        }
        if (!userIds.length) return fail(res, 400, 'Tidak ada pengguna pada target tersebut.');
        const rows = userIds.map((uid) => ({ user_id: uid, title, message, type: 'info', link }));
        const { error } = await supabase.from('notifications').insert(rows);
        if (error) throw error;
        await writeAudit(supabase, ctx, 'notification.broadcast', 'notifications', null, { target, recipients: rows.length, title });
        return res.status(201).json({ ok: true, recipients: rows.length });
      }
      return fail(res, 400, 'Aksi tidak dikenal.');
    }
    return fail(res, 405, 'Metode tidak diizinkan.');
  } catch (err) {
    console.error('notifications API error:', err);
    return res.status(500).json({ error: err.message || 'Terjadi kesalahan pada server.' });
  }
}

/* --------------------------------- search --------------------------------- */
const nowIso = () => new Date().toISOString();

async function searchHandler(req, res) {
  setCors(res);
  if (req.method !== 'GET') return fail(res, 405, 'Metode tidak diizinkan.');
  try {
    const q = clean(req.query.q || '', 60);
    if (q.length < 2) return res.status(200).json({ q, groups: [], total: 0 });
    const s = q.replace(/[,()%]/g, ' ').trim();
    const like = `%${s}%`;
    const newsOr = `status.eq.published,and(status.eq.scheduled,scheduled_at.lte.${nowIso()})`;
    const [pages, news, announcements, agendas, documents, books, services, works] = await Promise.all([
      supabase.from('pages').select('id,title,slug,subtitle').eq('is_published', true).or(`title.ilike.${like},subtitle.ilike.${like}`).limit(5),
      supabase.from('news').select('id,title,slug,excerpt,published_at').or(newsOr).or(`title.ilike.${like},excerpt.ilike.${like}`).order('published_at', { ascending: false }).limit(6),
      supabase.from('announcements').select('id,title,body,category,created_at').eq('status', 'published').or(`title.ilike.${like},body.ilike.${like}`).limit(4),
      supabase.from('agendas').select('id,title,slug,start_at,location').eq('is_published', true).or(`title.ilike.${like},location.ilike.${like}`).limit(4),
      supabase.from('documents').select('id,title,description,file_url,category').eq('is_published', true).or(`title.ilike.${like},description.ilike.${like}`).limit(4),
      supabase.from('books').select('id,title,author,summary').eq('is_published', true).or(`title.ilike.${like},author.ilike.${like}`).limit(5),
      supabase.from('services').select('id,name,slug,description').eq('is_published', true).or(`name.ilike.${like},description.ilike.${like}`).limit(4),
      supabase.from('student_works').select('id,title,slug,description,author_name').eq('status', 'published').or(`title.ilike.${like},description.ilike.${like},author_name.ilike.${like}`).limit(4),
    ]);
    const strip = (h) => (h || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180);
    const groups = [
      { type: 'Berita', items: (news.data || []).map((r) => ({ title: r.title, excerpt: r.excerpt || '', url: `/berita/${r.slug}`, meta: (r.published_at || '').slice(0, 10) })) },
      { type: 'Halaman', items: (pages.data || []).map((r) => ({ title: r.title, excerpt: r.subtitle || '', url: `/halaman/${r.slug}`, meta: 'Halaman' })) },
      { type: 'Pengumuman', items: (announcements.data || []).map((r) => ({ title: r.title, excerpt: strip(r.body), url: '/informasi/pengumuman', meta: r.category || 'Pengumuman' })) },
      { type: 'Agenda', items: (agendas.data || []).map((r) => ({ title: r.title, excerpt: r.location || '', url: '/akademik#agenda', meta: (r.start_at || '').slice(0, 10) })) },
      { type: 'Dokumen', items: (documents.data || []).map((r) => ({ title: r.title, excerpt: r.description || '', url: '/informasi/download', meta: r.category || 'Dokumen' })) },
      { type: 'Perpustakaan', items: (books.data || []).map((r) => ({ title: r.title, excerpt: r.author || '', url: `/perpustakaan/${r.id}`, meta: 'Katalog buku' })) },
      { type: 'Layanan', items: (services.data || []).map((r) => ({ title: r.name, excerpt: strip(r.description), url: '/informasi/layanan', meta: 'Layanan' })) },
      { type: 'Mading', items: (works.data || []).map((r) => ({ title: r.title, excerpt: r.description || '', url: `/mading/karya/${r.slug}`, meta: r.author_name || 'Karya siswa' })) },
    ].filter((g) => g.items.length);
    const total = groups.reduce((n, g) => n + g.items.length, 0);
    return res.status(200).json({ q, groups, total });
  } catch (err) {
    console.error('search API error:', err);
    return res.status(500).json({ error: err.message || 'Terjadi kesalahan pada server.' });
  }
}

/* --------------------------------- sitemap -------------------------------- */
const SITEMAP_STATIC = ['/', '/profil', '/akademik', '/warga-sekolah', '/berita', '/galeri', '/informasi', '/informasi/pengumuman', '/informasi/pengaduan', '/informasi/layanan', '/informasi/faq', '/informasi/buku-tamu', '/informasi/ppid', '/informasi/download', '/informasi/tautan', '/informasi/live', '/spmb', '/perpustakaan', '/mading', '/mading/kirim', '/cari', '/ulasan', '/alumni', '/kalender', '/barang-hilang', '/kontak', '/kebijakan-privasi'];

const sitemapEsc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function sitemapHandler(req, res) {
  setCors(res);
  try {
    const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost';
    const base = `https://${host}`;
    const [news, pages, galleries, works] = await Promise.all([
      supabase.from('news').select('slug,published_at').eq('status', 'published').order('published_at', { ascending: false }).limit(500),
      supabase.from('pages').select('slug,updated_at').eq('is_published', true).limit(200),
      supabase.from('galleries').select('slug,created_at').eq('is_published', true).limit(200),
      supabase.from('student_works').select('slug,published_at').eq('status', 'published').limit(300),
    ]);
    const urls = [
      ...SITEMAP_STATIC.map((p) => ({ loc: base + p, lastmod: null, prio: p === '/' ? '1.0' : '0.7' })),
      ...(news.data || []).map((n) => ({ loc: `${base}/berita/${n.slug}`, lastmod: n.published_at, prio: '0.8' })),
      ...(pages.data || []).map((p) => ({ loc: `${base}/halaman/${p.slug}`, lastmod: p.updated_at, prio: '0.6' })),
      ...(galleries.data || []).map((g) => ({ loc: `${base}/galeri/${g.slug}`, lastmod: g.created_at, prio: '0.5' })),
      ...(works.data || []).map((w) => ({ loc: `${base}/mading/karya/${w.slug}`, lastmod: w.published_at, prio: '0.5' })),
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${sitemapEsc(u.loc)}</loc>${u.lastmod ? `<lastmod>${sitemapEsc(String(u.lastmod).slice(0, 10))}</lastmod>` : ''}<priority>${u.prio}</priority></url>`).join('\n')}\n</urlset>`;
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=600');
    return res.status(200).send(xml);
  } catch (err) {
    console.error('sitemap error', err);
    return res.status(500).send('<error>sitemap unavailable</error>');
  }
}

/* -------------------------------- analytics ------------------------------- */
const EVENT_TYPES = ['page_view', 'session_start', 'outbound_click', 'file_download', 'search', 'form_submit', 'news_view', 'announcement_view', 'portal_view', 'cta_click', 'banner_view', 'banner_click'];

function analyticsTop(map, n = 8) {
  return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, n).map(([label, value]) => ({ label, value }));
}

function aggregateAnalytics(events) {
  const out = {
    page_views: 0, sessions: 0, events: 0, visitors: new Set(), sessionDates: {},
    paths: {}, referrers: {}, devices: {}, browsers: {}, os: {}, screens: {}, utm: {}, searches: {}, cta: {}, banners: {},
  };
  for (const e of events) {
    if (e.is_internal) continue;
    out.events++;
    const sid = e.session_id || null;
    const day = (e.created_at || '').slice(0, 10);
    if (e.event_type === 'page_view') {
      out.page_views++;
      if (sid) out.visitors.add(sid);
      out.paths[e.path || '/'] = (out.paths[e.path || '/'] || 0) + 1;
      if (sid) (out.sessionDates[sid] || (out.sessionDates[sid] = new Set())).add(day);
    }
    if (e.event_type === 'session_start') out.sessions++;
    if (e.referrer) {
      try {
        const host = new URL(e.referrer).hostname.replace(/^www\./, '');
        if (host && !host.includes('localhost')) out.referrers[host] = (out.referrers[host] || 0) + 1;
      } catch { /* ignore malformed referrer */ }
    }
    if (e.device) out.devices[e.device] = (out.devices[e.device] || 0) + 1;
    if (e.browser) out.browsers[e.browser] = (out.browsers[e.browser] || 0) + 1;
    if (e.os) out.os[e.os] = (out.os[e.os] || 0) + 1;
    if (e.screen_class) out.screens[e.screen_class] = (out.screens[e.screen_class] || 0) + 1;
    if (e.utm_source) out.utm[e.utm_source] = (out.utm[e.utm_source] || 0) + 1;
    if (e.event_type === 'search' && e.search_term) out.searches[e.search_term] = (out.searches[e.search_term] || 0) + 1;
    if (e.event_type === 'cta_click') {
      let label = 'CTA';
      try { label = (typeof e.meta === 'string' ? JSON.parse(e.meta) : e.meta)?.label || 'CTA'; } catch { /* ignore */ }
      out.cta[label] = (out.cta[label] || 0) + 1;
    }
    if (e.event_type === 'banner_view' || e.event_type === 'banner_click') {
      let label = 'Banner';
      try { label = (typeof e.meta === 'string' ? JSON.parse(e.meta) : e.meta)?.title || 'Banner'; } catch { /* ignore */ }
      const key = `${e.event_type === 'banner_click' ? 'Klik' : 'Tayang'}: ${label}`;
      out.banners[key] = (out.banners[key] || 0) + 1;
    }
  }
  const returning = Object.values(out.sessionDates).filter((s) => s.size > 1).length;
  return {
    page_views: out.page_views,
    sessions: out.sessions,
    events: out.events,
    unique_visitors: out.visitors.size,
    returning_visitors: returning,
    top_pages: analyticsTop(out.paths, 10),
    referrers: analyticsTop(out.referrers, 8),
    devices: analyticsTop(out.devices, 6),
    browsers: analyticsTop(out.browsers, 6),
    os: analyticsTop(out.os, 6),
    screens: analyticsTop(out.screens, 6),
    utm_sources: analyticsTop(out.utm, 8),
    searches: analyticsTop(out.searches, 10),
    cta_clicks: analyticsTop(out.cta, 8),
    banner_interactions: analyticsTop(out.banners, 8),
  };
}

async function analyticsHandler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method === 'POST') {
      const ip = getIp(req);
      if (!rateLimit(`analytics:${ip}`, 180, 60000)) return fail(res, 429, 'Terlalu banyak event.');
      const body = req.body || {};
      const eventType = EVENT_TYPES.includes(body.event_type) ? body.event_type : null;
      if (!eventType) return fail(res, 400, 'event_type tidak valid.');
      const ua = req.headers['user-agent'] || '';
      const { device, browser, os } = parseUA(ua);
      let isInternal = false;
      if (req.headers.authorization) {
        const ctx = await getAuth(req);
        if (ctx?.isStaff) isInternal = true;
      }
      const row = {
        event_type: eventType,
        path: clean(body.path, 240) || '/',
        referrer: clean(body.referrer, 300),
        session_id: clean(body.session_id, 64),
        device,
        browser,
        os,
        screen_class: clean(body.screen_class, 20),
        utm_source: clean(body.utm_source, 80),
        utm_medium: clean(body.utm_medium, 80),
        utm_campaign: clean(body.utm_campaign, 80),
        search_term: clean(body.search_term, 100),
        meta: body.meta && typeof body.meta === 'object' ? body.meta : null,
        is_internal: isInternal,
      };
      const { error } = await supabase.from('analytics_events').insert(row);
      if (error) throw error;

      if (!isInternal && (eventType === 'page_view' || eventType === 'session_start')) {
        // Daily aggregate. The table has no unique(date) constraint, so concurrent
        // events could create duplicate rows (this previously broke the chart).
        // We now fold any duplicates into the first row of the day (self-healing)
        // and the GET handler aggregates by date as well.
        // Daily bucket uses WITA (Asia/Makassar, UTC+8) so the school's day boundary is respected.
        const date = new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
        const pv = eventType === 'page_view' ? 1 : 0;
        const ss = eventType === 'session_start' ? 1 : 0;
        const { data: rows } = await supabase.from('analytics_daily').select('*').eq('date', date).order('id', { ascending: true });
        if (rows && rows.length) {
          const base = rows[0];
          const totals = rows.reduce((acc, r) => ({ pv: acc.pv + (r.page_views || 0), ss: acc.ss + (r.sessions || 0), uv: acc.uv + (r.unique_visitors || 0) }), { pv: 0, ss: 0, uv: 0 });
          await supabase.from('analytics_daily').update({
            page_views: totals.pv + pv,
            sessions: totals.ss + ss,
            unique_visitors: totals.uv + ss,
            updated_at: new Date().toISOString(),
          }).eq('id', base.id);
          if (rows.length > 1) {
            await supabase.from('analytics_daily').delete().in('id', rows.slice(1).map((r) => r.id));
          }
        } else {
          await supabase.from('analytics_daily').insert({ date, page_views: pv, sessions: ss, unique_visitors: ss, updated_at: new Date().toISOString() });
        }
      }
      return res.status(200).json({ ok: true });
    }

    if (req.method === 'GET') {
      const ctx = await getAuth(req);
      if (!ctx) return fail(res, 401, 'Silakan masuk terlebih dahulu.');
      if (!can(ctx, 'analytics.view')) return fail(res, 403, 'Akses ditolak.');
      const range = Math.min(365, Math.max(1, parseInt(req.query.range || '30', 10) || 30));
      const now = new Date();
      const since = new Date(now.getTime() - range * 86400000);
      const prevSince = new Date(since.getTime() - range * 86400000);
      const cols = 'event_type,path,referrer,session_id,device,browser,os,screen_class,utm_source,utm_medium,utm_campaign,search_term,meta,is_internal,created_at';
      const [curRes, prevRes, dailyRes, newsRes] = await Promise.all([
        supabase.from('analytics_events').select(cols).gte('created_at', since.toISOString()).order('created_at', { ascending: false }).limit(20000),
        supabase.from('analytics_events').select(cols).gte('created_at', prevSince.toISOString()).lt('created_at', since.toISOString()).limit(20000),
        supabase.from('analytics_daily').select('*').gte('date', since.toISOString().slice(0, 10)).order('date', { ascending: true }),
        supabase.from('news').select('id,title,slug,views').eq('status', 'published').order('views', { ascending: false }).limit(5),
      ]);
      if (curRes.error) throw curRes.error;
      // Aggregate daily rows by date (defensive: tolerates duplicate rows per date).
      const dailyMap = new Map();
      for (const r of dailyRes.data || []) {
        const cur = dailyMap.get(r.date) || { date: r.date, page_views: 0, unique_visitors: 0, sessions: 0 };
        cur.page_views += r.page_views || 0;
        cur.unique_visitors += r.unique_visitors || 0;
        cur.sessions += r.sessions || 0;
        dailyMap.set(r.date, cur);
      }
      const daily = [...dailyMap.values()].sort((a, b) => String(a.date).localeCompare(String(b.date)));
      return res.status(200).json({
        range,
        current: aggregateAnalytics(curRes.data || []),
        previous: aggregateAnalytics(prevRes.data || []),
        daily,
        top_news: newsRes.data || [],
        generated_at: now.toISOString(),
      });
    }

    return fail(res, 405, 'Metode tidak diizinkan.');
  } catch (err) {
    console.error('analytics API error:', err);
    return res.status(500).json({ error: err.message || 'Terjadi kesalahan pada server.' });
  }
}



/* ---------------------------------- hero ---------------------------------- */
async function heroHandler(req, res) {
  setCors(res);
  try {
    const [slides, settings] = await Promise.all([
      supabase
        .from('hero_slides')
        .select('*')
        .eq('is_published', true)
        .order('sort_order', { ascending: true })
        .limit(8),
      supabase.from('site_settings').select('key,value'),
    ]);
    if (slides.error) throw slides.error;
    const map = {};
    for (const r of settings.data || []) if (!String(r.key).startsWith('x_')) map[r.key] = r.value;
    return res.status(200).json({ slides: slides.data || [], settings: map, sections: map.home_sections || null });
  } catch (err) {
    console.error('hero API error:', err);
    return res.status(500).json({ error: err.message || 'Terjadi kesalahan pada server.' });
  }
}

/* ------------------------------- dispatcher ------------------------------- */
const ROUTES = {
  me: meHandler,
  notifications: notificationsHandler,
  search: searchHandler,
  sitemap: sitemapHandler,
  analytics: analyticsHandler,
  'db-wake': dbWakeHandler,
  // Rilis 5.0 — fitur baru (Prompt Induk §7) via SATU gateway function
  reviews: reviewsHandler,
  polls: pollsHandler,
  comments: commentsHandler,
  reactions: reactionsHandler,
  'lost-items': lostItemsHandler,
  alumni: alumniHandler,
  push: pushHandler,
  completeness: completenessHandler,
  hero: heroHandler,
};

export default async function handler(req, res) {
  const slug = req.query.path;
  const seg = Array.isArray(slug) ? slug : typeof slug === 'string' ? [slug] : [];
  const fn = ROUTES[(seg[0] || '').toLowerCase()];
  if (!fn) return res.status(404).json({ error: `Endpoint tidak dikenal: /api/${seg[0] || ''}` });
  return fn(req, res);
}

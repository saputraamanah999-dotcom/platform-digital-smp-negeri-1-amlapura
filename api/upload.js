// Supabase Storage gateway: validated uploads, private signed URLs, media deletion.
// POST { fileName, fileBase64, contentType, folder, scope: 'public'|'form'|'private' }
// GET  ?sign=<path>  -> temporary signed URL (staff only)
// DELETE ?id=<media_files.id> -> usage-checked delete (media.manage)
//
// Keamanan unggahan (Prompt Update Fitur):
//  - Gambar HANYA JPG/JPEG maksimal 5 MB; SVG/HTML/PHP/ZIP/tipe lain ditolak.
//  - Pemeriksaan isi berkas (magic bytes) di server, bukan sekadar nama.
//  - Setiap gambar dibuat ULANG dengan sharp: EXIF & data GPS dibuang,
//    dimensi dibatasi, nama berkas acak (UUID) sehingga tidak bisa dieksekusi.
import sharp from 'sharp';
import supabase from './db-client.js';
import { getAuth, can } from './_lib/auth.js';
import { setCors, clean, getIp, rateLimit, randomCode, slugify, writeAudit, fail } from './_lib/http.js';
import { checkImageUpload, isJpegMagic, IMAGE_MAX_BYTES } from './_lib/imageSecurity.js';

const MIME_EXT = {
  'image/jpeg': ['jpg', 'jpeg'],
  'application/pdf': ['pdf'], 'application/msword': ['doc'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['docx'],
  'application/vnd.ms-excel': ['xls'], 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['xlsx'],
  'text/plain': ['txt'],
};
const MAX_BYTES = 3 * 1024 * 1024; // dokumen: Vercel serverless request body limit 4.5MB (base64 +33%)
const IMAGE_REENCODE_MAX = 2000; // sisi terpanjang setelah dibuat ulang
const PUBLIC_BUCKETS = ['public-school-assets', 'public-news-media', 'public-documents'];
const PRIVATE_BUCKET = 'private-attachments';

function magicOk(buffer, mime) {
  const hex = buffer.subarray(0, 12).toString('hex');
  if (mime === 'application/pdf') return buffer.subarray(0, 4).toString() === '%PDF';
  return true; // office/text: bergantung pada allowlist ekstensi + MIME
}

const USAGE_CHECKS = [
  ['news', 'cover_url'], ['pages', 'cover_url'], ['galleries', 'cover_url'], ['gallery_items', 'media_url'],
  ['documents', 'file_url'], ['teachers', 'photo_url'], ['programs', 'image_url'], ['facilities', 'image_url'],
  ['achievements', 'image_url'], ['partners', 'logo_url'], ['agendas', 'poster_url'], ['livestreams', 'poster_url'],
  ['student_works', 'file_url'], ['public_information', 'file_url'], ['site_settings', 'value'],
];

/** Buat ulang JPG dengan sharp: buang metadata/EXIF/GPS, batasi dimensi. */
async function rebuildJpeg(buffer) {
  return sharp(buffer, { limitInputPixels: 40_000_000, failOn: 'warning' })
    .rotate() // patuhi orientasi EXIF sebelum metadata dibuang
    .resize({ width: IMAGE_REENCODE_MAX, height: IMAGE_REENCODE_MAX, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 85, mozjpeg: true })
    .toBuffer();
}

export default async function handler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method === 'GET') {
      const ctx = await getAuth(req);
      if (!ctx) return fail(res, 401, 'Silakan masuk terlebih dahulu.');
      if (!can(ctx, ['media.manage', 'services_queue.manage', 'admissions.manage', 'operations.manage', 'settings.manage', 'profile.manage'])) {
        return fail(res, 403, 'Akses ditolak.');
      }
      const path = clean(req.query.sign || '', 300);
      if (!path || path.includes('..')) return fail(res, 400, 'Path tidak valid.');
      const { data, error } = await supabase.storage.from(PRIVATE_BUCKET).createSignedUrl(path, 120);
      if (error) return fail(res, 404, 'Berkas privat tidak ditemukan.');
      return res.status(200).json({ url: data.signedUrl, expires_in: 120 });
    }

    if (req.method === 'DELETE') {
      const ctx = await getAuth(req);
      if (!ctx) return fail(res, 401, 'Silakan masuk terlebih dahulu.');
      if (!can(ctx, 'media.manage')) return fail(res, 403, 'Akses ditolak.');
      const id = req.query.id || req.body?.id;
      if (!id) return fail(res, 400, 'ID media wajib disertakan.');
      const { data: media } = await supabase.from('media_files').select('*').eq('id', id).maybeSingle();
      if (!media) return fail(res, 404, 'Media tidak ditemukan.');
      const used = [];
      if (media.url) {
        for (const [table, col] of USAGE_CHECKS) {
          const { data } = await supabase.from(table).select('id').eq(col, media.url).limit(1);
          if (data?.length) used.push(`${table}.${col}`);
        }
      }
      if (used.length) {
        return fail(res, 409, `Berkas masih digunakan pada: ${used.join(', ')}. Ganti referensinya terlebih dahulu sebelum menghapus.`);
      }
      const bucket = media.path?.startsWith('private/') ? PRIVATE_BUCKET : (PUBLIC_BUCKETS.find((b) => media.url?.includes(`/${b}/`)) || 'public-school-assets');
      const objectPath = media.path?.replace(/^private\//, '');
      if (objectPath) await supabase.storage.from(bucket).remove([objectPath]);
      await supabase.from('media_files').delete().eq('id', id);
      await writeAudit(supabase, ctx, 'media.delete', 'media_files', id, { file_name: media.file_name });
      return res.status(200).json({ ok: true });
    }

    if (req.method !== 'POST') return fail(res, 405, 'Metode tidak diizinkan.');
    const ip = getIp(req);
    const b = req.body || {};
    const scope = ['public', 'form', 'private'].includes(b.scope) ? b.scope : 'public';
    let ctx = null;
    if (scope === 'public' || scope === 'private') {
      ctx = await getAuth(req);
      if (!ctx) return fail(res, 401, 'Silakan masuk terlebih dahulu.');
      const allowed = can(ctx, ['media.manage', 'news.manage', 'pages.manage', 'galleries.manage', 'profile.manage', 'documents.manage', 'services_queue.manage', 'operations.manage', 'settings.manage', 'academics.manage', 'library.manage']);
      if (!allowed) return fail(res, 403, 'Anda tidak memiliki izin mengunggah berkas.');
      if (!rateLimit(`upload-user:${ctx.user.email}`, 40, 600000)) {
        return fail(res, 429, 'Batas unggahan tercapai (40 berkas / 10 menit). Coba lagi nanti.');
      }
    } else {
      if (!rateLimit(`upload:${ip}`, 6, 600000)) return fail(res, 429, 'Terlalu banyak unggahan. Coba lagi beberapa menit lagi.');
    }

    const fileName = clean(b.fileName || 'berkas', 160);
    const contentType = String(b.contentType || '').toLowerCase().split(';')[0].trim();
    const ext = (fileName.split('.').pop() || '').toLowerCase();
    if (ext === 'svg' || contentType === 'image/svg+xml') {
      return fail(res, 400, 'Berkas SVG tidak diizinkan karena dapat menyimpan skrip. Gunakan JPG.');
    }
    if (['php', 'html', 'htm', 'js', 'zip', 'exe', 'sh', 'bat', 'phtml'].includes(ext)) {
      return fail(res, 400, 'Tipe berkas berbahaya ditolak.');
    }

    if (typeof b.fileBase64 !== 'string' || !b.fileBase64) return fail(res, 400, 'Berkas tidak terbaca.');
    let buffer;
    try { buffer = Buffer.from(b.fileBase64, 'base64'); } catch { return fail(res, 400, 'Berkas tidak valid.'); }
    if (!buffer.length) return fail(res, 400, 'Berkas kosong.');

    const looksImage = contentType.startsWith('image/') || ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'tiff', 'svg'].includes(ext);

    if (looksImage) {
      // ===== Alur gambar: HANYA JPG, divalidasi isi + dibuat ulang di server =====
      const verdict = checkImageUpload(buffer, { declaredMime: contentType, fileName });
      if (!verdict.ok) return fail(res, verdict.code, verdict.error);
      let out;
      try {
        out = await rebuildJpeg(buffer);
      } catch (err) {
        return fail(res, 400, 'Gambar tidak dapat diproses. Pastikan berkas JPG yang valid (maksimal 5 MB).');
      }
      if (!out?.length) return fail(res, 400, 'Gambar tidak dapat diproses.');
      buffer = out; // hasil bersih tanpa EXIF/GPS
    } else {
      // ===== Alur dokumen: allowlist ketat, ukuran maksimal 3 MB =====
      if (!MIME_EXT[contentType]) {
        return fail(res, 400, 'Tipe berkas tidak diizinkan. Gunakan JPG untuk gambar, atau PDF/dokumen Office/TXT untuk dokumen.');
      }
      if (!MIME_EXT[contentType].includes(ext)) {
        return fail(res, 400, 'Ekstensi berkas tidak cocok dengan tipe yang dinyatakan.');
      }
      if (buffer.length > MAX_BYTES) return fail(res, 413, 'Ukuran dokumen melebihi batas 3 MB.');
      if (!magicOk(buffer, contentType)) return fail(res, 400, 'Isi berkas tidak sesuai dengan tipe yang dinyatakan.');
    }

    const folder = slugify(clean(b.folder || 'umum', 60));
    const safeImageExt = looksImage ? 'jpg' : ext;
    let bucket;
    let path;
    if (scope === 'public') {
      // Dokumen Pusat Download (folder dokumen*) hanya PDF dan dari petugas berizin documents.manage/settings.manage.
      if (folder.startsWith('dokumen')) {
        if (safeImageExt !== 'pdf' || !can(ctx, ['documents.manage', 'settings.manage'])) {
          return fail(res, 403, 'Dokumen pusat unduhan hanya berformat PDF dan dikelola petugas berizin.');
        }
      }
      bucket = folder.startsWith('dokumen') ? 'public-documents' : folder.startsWith('berita') ? 'public-news-media' : 'public-school-assets';
      path = `${folder}/${Date.now()}-${randomCode('', 8).toLowerCase()}.${safeImageExt}`;
    } else {
      // Berkas formulir (SPMB, pengaduan, dll.) disimpan PRIVAT; dibuka petugas via tautan bertanda tangan.
      bucket = PRIVATE_BUCKET;
      path = `forms/${Date.now()}-${randomCode('', 10).toLowerCase()}.${safeImageExt}`;
    }
    const { error: upErr } = await supabase.storage.from(bucket).upload(path, buffer, {
      contentType: looksImage ? 'image/jpeg' : contentType, upsert: false,
    });
    if (upErr) throw upErr;
    const { data: pub } = supabase.storage.from(bucket).getPublicUrl(path);
    const url = scope === 'public' ? pub.publicUrl : null;

    if (scope === 'public' && ctx) {
      await supabase.from('media_files').insert({
        file_name: fileName, url, path, mime_type: looksImage ? 'image/jpeg' : contentType,
        size_bytes: buffer.length, folder,
        alt_text: clean(b.altText || '', 200), category: clean(b.category || folder, 60), uploaded_by: ctx.user.email,
      });
    }
    return res.status(201).json({ ok: true, url, path, name: fileName, size: buffer.length, scope });
  } catch (err) {
    console.error('upload API error:', err);
    return res.status(500).json({ error: err.message || 'Gagal memproses berkas.' });
  }
}

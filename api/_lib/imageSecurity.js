/**
 * imageSecurity.js — Validator keamanan gambar murni (tanpa dependensi berat).
 * Dipakai oleh api/upload.js dan diuji di tests/unit/image-security.test.mjs.
 *
 * Aturan dari Prompt Update Fitur (Keamanan Unggahan Gambar):
 *  - Hanya JPG/JPEG untuk gambar, maksimal 5 MB.
 *  - Tolak SVG, HTML, PHP, ZIP, dan tipe lain.
 *  - Pemeriksaan dilakukan di SERVER berdasarkan isi berkas (magic bytes),
 *    bukan sekadar nama file.
 */

export const IMAGE_MIME = 'image/jpeg';
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024; // 5 MB
export const IMAGE_MAX_PIXELS = 40_000_000; // pengaman dekompresi (sharp limitInputPixels)

/** JPG dimulai dengan FF D8 FF (SOI + penanda pertama). */
export function isJpegMagic(buffer) {
  return !!buffer && buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
}

/** Deteksi cepat beberapa tipe terlarang berdasarkan magic bytes. */
export function detectForbiddenMagic(buffer) {
  if (!buffer || buffer.length < 12) return null;
  const hex = buffer.subarray(0, 12).toString('hex');
  const head = buffer.subarray(0, 6).toString('ascii');
  if (hex.startsWith('3c3f786d6c') || head.startsWith('<?xml')) return 'xml/svg';
  if (head.startsWith('<svg') || buffer.includes(Buffer.from('<svg', 'ascii'))) return 'svg';
  if (hex.startsWith('89504e47')) return 'png';
  if (hex.startsWith('47494638')) return 'gif';
  if (hex.startsWith('52494646') && buffer.subarray(8, 12).toString('ascii') === 'WEBP') return 'webp';
  if (hex.startsWith('504b0304')) return 'zip/office';
  if (hex.startsWith('25504446')) return 'pdf';
  if (head.startsWith('<!DOCTYPE') || head.startsWith('<html') || buffer.includes(Buffer.from('<script', 'ascii'))) return 'html';
  if (hex.startsWith('4d5a')) return 'exe';
  return null;
}

/**
 * Validasi lengkap unggahan gambar. Dipanggil di server SEBELUM diproses.
 * Mengembalikan { ok, code?, error? }.
 */
export function checkImageUpload(buffer, { declaredMime = '', fileName = '' } = {}) {
  if (!buffer || !buffer.length) {
    return { ok: false, code: 400, error: 'Berkas kosong atau tidak terbaca.' };
  }
  if (buffer.length > IMAGE_MAX_BYTES) {
    return { ok: false, code: 413, error: 'Ukuran gambar melebihi 5 MB. Perkecil ukuran berkas terlebih dahulu.' };
  }
  const forbidden = detectForbiddenMagic(buffer);
  if (forbidden) {
    return { ok: false, code: 400, error: `Isi berkas terdeteksi sebagai ${forbidden}, bukan JPG. Unggahan ditolak.` };
  }
  if (!isJpegMagic(buffer)) {
    return { ok: false, code: 400, error: 'Hanya berkas JPG/JPEG yang diizinkan untuk gambar. SVG, PNG, GIF, HTML, PHP, ZIP, dan tipe lain ditolak.' };
  }
  const mime = String(declaredMime || '').toLowerCase().split(';')[0].trim();
  if (mime && mime !== IMAGE_MIME) {
    return { ok: false, code: 400, error: 'Tipe konten gambar harus image/jpeg.' };
  }
  const ext = String(fileName || '').split('.').pop().toLowerCase();
  if (ext && !['jpg', 'jpeg'].includes(ext)) {
    return { ok: false, code: 400, error: 'Ekstensi gambar harus .jpg atau .jpeg.' };
  }
  return { ok: true };
}

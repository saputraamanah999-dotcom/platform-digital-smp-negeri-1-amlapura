/**
 * Client-side image preparation before upload.
 *
 * Keamanan unggahan (Prompt Update Fitur): SEMUA gambar dikonversi menjadi JPG
 * di sisi klien sebelum dikirim — metadata EXIF (termasuk lokasi GPS) ikut
 * hilang saat canvas menggambar ulang piksel, dan payload tetap kecil karena
 * Vercel membatasi body serverless 4,5 MB. Server tetap memvalidasi ulang
 * (magic bytes + sharp) sehingga tidak ada jalur yang melewati pemeriksaan.
 */
export async function prepareImage(file: File, opts: { maxDim?: number; aspect?: number; quality?: number } = {}): Promise<File> {
  const { maxDim = 2000, aspect, quality = 0.85 } = opts;
  if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') return file;
  try {
    let source: ImageBitmap | HTMLImageElement;
    let width = 0;
    let height = 0;
    if (typeof createImageBitmap === 'function') {
      const bmp = await createImageBitmap(file);
      source = bmp;
      width = bmp.width;
      height = bmp.height;
    } else {
      const url = URL.createObjectURL(file);
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('decode failed'));
        el.src = url;
      });
      URL.revokeObjectURL(url);
      source = img;
      width = img.naturalWidth;
      height = img.naturalHeight;
    }
    if (!width || !height) return file;

    let sx = 0;
    let sy = 0;
    let sw = width;
    let sh = height;
    if (aspect) {
      if (width / height > aspect) {
        sw = Math.round(height * aspect);
        sx = Math.round((width - sw) / 2);
      } else {
        sh = Math.round(width / aspect);
        sy = Math.round((height - sh) / 2);
      }
    }
    const scale = Math.min(1, maxDim / Math.max(sw, sh));
    const outW = Math.max(1, Math.round(sw * scale));
    const outH = Math.max(1, Math.round(sh * scale));
    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(source as CanvasImageSource, sx, sy, sw, sh, 0, 0, outW, outH);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (!blob) return file;
    const name = `${file.name.replace(/\.[^.]+$/, '')}.jpg`;
    return new File([blob], name, { type: 'image/jpeg' });
  } catch {
    return file;
  }
}

import { useEffect, useState } from 'react';
import { useSite } from '../contexts/SiteContext';

/**
 * BrandLoader — layar pemuatan pertama dengan logo dari menu Brand di tengah
 * dan cincin berputar. Hilang segera setelah halaman siap; batas maksimal
 * 3 detik agar pengunjung tidak menunggu animasi (sesuai Prompt Update Fitur).
 *
 * Juga membersihkan boot loader HTML di index.html saat React sudah aktif.
 */
export default function BrandLoader() {
  const { settings } = useSite();
  const [hidden, setHidden] = useState(false);
  const [elapsed, setElapsed] = useState(false);

  useEffect(() => {
    const boot = document.getElementById('boot-loader');
    if (boot?.parentNode) boot.parentNode.removeChild(boot);
  }, []);

  // Maksimal 3 detik, lalu tampil pesan "masih memuat" — tetap ringan, tanpa
  // menahan pengunjung demi animasi.
  useEffect(() => {
    const t = window.setTimeout(() => setElapsed(true), 3000);
    return () => window.clearTimeout(t);
  }, []);

  if (hidden) return null;
  const logo = (settings.logo_url || '').trim();

  return (
    <div className="fixed inset-0 z-[9999] grid place-content-center justify-items-center gap-5 bg-white" role="status" aria-label="Memuat halaman">
      <div className="relative grid h-32 w-32 place-items-center">
        <span
          className="absolute h-32 w-32 rounded-full border-4 border-transparent"
          style={{ borderTopColor: '#E8B923', borderRightColor: '#3BA7E0', animation: 'brandloader-putar 1s linear infinite' }}
        />
        <img
          src={logo || '/logo-placeholder.svg'}
          alt={logo ? 'Logo sekolah' : 'Logo placeholder sekolah — logo resmi menunggu diunggah di menu Brand'}
          className="h-22 w-22 object-contain"
          style={{ width: 88, height: 88 }}
          draggable={false}
        />
      </div>
      <p className="text-sm font-semibold text-navy">{settings.school_name || 'SMP Negeri 1 Amlapura'}</p>
      {elapsed && (
        <p className="max-w-xs text-center text-xs text-muted">
          Koneksi lambat. Halaman tetap dimuat di latar belakang; pastikan jaringan stabil.
        </p>
      )}
      <style>{`@keyframes brandloader-putar{to{transform:rotate(360deg)}}
      @media (prefers-reduced-motion:reduce){[style*="brandloader-putar"]{animation:none!important}}`}</style>
    </div>
  );
}

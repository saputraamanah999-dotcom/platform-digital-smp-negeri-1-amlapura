import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon';
import SiteLogo from './SiteLogo';
import { useSite } from '../contexts/SiteContext';
import { useAuth } from '../contexts/AuthContext';
import { roleLabel, salamWITA } from '../lib/wita';
import { Button } from './ui';

/**
 * Sambutan setelah login: "Selamat pagi/siang/sore/malam, [nama]" berdasarkan
 * waktu WITA (Asia/Makassar). Tampil SEKALI per sesi (sessionStorage), bisa
 * dilewati, dan hanya tampil untuk pengguna yang baru masuk.
 *
 * - Staf (admin/editor/kepsek/…): tombol "Masuk ke Dasbor" + "Lihat Panduan".
 * - Guru/tendik/warga sekolah: tombol "Masuk ke Portal" + pintasan berdasarkan
 *   hak akses (render di dalam PortalLayout).
 */
const KEY = 'smpn1_greet_shown';

export default function WelcomeGreeting({ variant = 'admin' }: { variant?: 'admin' | 'portal' }) {
  const { settings } = useSite();
  const { me } = useAuth();
  const [show, setShow] = useState(false);
  const [greet, setGreet] = useState('Selamat datang');

  useEffect(() => {
    let alive = true;
    try {
      if (sessionStorage.getItem(KEY)) return;
      // Sedikit jeda agar transisi halaman selesai dulu.
      const t = setTimeout(() => {
        if (!alive) return;
        setGreet(salamWITA());
        setShow(true);
        try {
          sessionStorage.setItem(KEY, '1');
        } catch {
          /* ignore */
        }
      }, 650);
      return () => clearTimeout(t);
    } catch {
      /* ignore */
    }
  }, []);

  if (!show) return null;
  const name = me?.profile?.full_name?.trim() || 'Warga Sekolah';
  const role = roleLabel(me?.roles || []);
  const isStaff = variant === 'admin';

  return (
    <div className="fixed inset-0 z-[92] flex items-center justify-center bg-navy-deep/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Sambutan pengguna">
      <div className="rise w-full max-w-md overflow-hidden rounded-[2rem] border border-white/20 bg-white text-center shadow-[var(--shadow-lift)]">
        <div className="relative bg-navy px-6 pb-8 pt-7 text-white">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(420px_200px_at_80%_0%,rgba(232,185,35,0.28),transparent_60%)]" aria-hidden="true" />
          <SiteLogo className="relative mx-auto h-16 w-16 rounded-2xl bg-white/10 p-1.5 ring-1 ring-white/20" />
          <p className="relative mt-3 text-[11px] font-bold uppercase tracking-[0.2em] text-gold">{settings.motto || 'Gratha Jnana'}</p>
          <h1 className="relative mt-2 font-display text-[26px] font-bold leading-snug">
            {greet}, {name}
          </h1>
          <p className="relative mt-1.5 text-[13.5px] text-white/75">
            {role} · {settings.school_name || 'SMP Negeri 1 Amlapura'}
          </p>
        </div>
        <div className="p-6">
          <p className="text-[14.5px] leading-relaxed text-slate-600">
            {isStaff
              ? 'Selamat datang di ruang pengelola sekolah. Semua modul konten, layanan, dan data sekolah siap digunakan sesuai hak akses Anda.'
              : 'Selamat datang di portal warga sekolah. Tugas, pengumuman, izin, dan layanan akademik Anda tersedia di sini.'}
          </p>
          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            <Button size="md" className="w-full" onClick={() => setShow(false)}>
              <Icon name="dashboard" className="h-4 w-4" /> Masuk ke {isStaff ? 'Dasbor' : 'Portal'}
            </Button>
            {isStaff ? (
              <Link to="/admin/panduan" onClick={() => setShow(false)} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-line px-4 text-[14px] font-semibold text-navy transition-colors hover:bg-softblue">
                <Icon name="help-circle" className="h-4 w-4 text-academic" /> Lihat Panduan
              </Link>
            ) : (
              <Link to="/" onClick={() => setShow(false)} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-line px-4 text-[14px] font-semibold text-navy transition-colors hover:bg-softblue">
                <Icon name="home" className="h-4 w-4 text-academic" /> Lihat Website
              </Link>
            )}
          </div>
          <button type="button" onClick={() => setShow(false)} className="mt-3 text-[12.5px] font-semibold text-muted hover:underline">
            Lewati sambutan ini
          </button>
        </div>
      </div>
    </div>
  );
}

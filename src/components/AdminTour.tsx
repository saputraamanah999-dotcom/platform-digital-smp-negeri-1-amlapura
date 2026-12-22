import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from './Icon';
import { Button, cn } from './ui';

/**
 * Tur pengguna baru yang BISA DIPRAKTIKKAN.
 *
 * Prinsip (memperbaiki tur lama yang sorotannya meleset dan elemen tidak bisa
 * ditekan):
 *  1. Sorotan memakai 4 panel gelap (atas, bawah, kiri, kanan) yang hanya
 *     menutupi area DI LUAR kotak target — sehingga elemen yang ditunjuk tetap
 *     terlihat dan tetap bisa diketuk langsung.
 *  2. Ketika pengguna mengetuk elemen yang ditunjuk, aksinya benar-benar
 *     terjadi (menu terbuka, halaman pindah), lalu tur otomatis lanjut ke
 *     langkah berikutnya setelah jeda singkat.
 *  3. Posisi sorotan dihitung ulang saat gulir, animasi, pindah halaman, dan
 *     perubahan ukuran layar (interval 150 ms + event resize/scroll).
 *  4. Gulir otomatis ke elemen sebelum sorotan ditampilkan.
 *  5. Jika elemen tidak ditemukan, langkah dilewati dengan aman.
 *  6. Langkah berbahaya (hapus/terbitkan) HANYA dijelaskan — tidak menempelkan
 *     listener klik sehingga tidak bisa terpicu dari tur.
 *  7. Ada Kembali, Berikutnya, Lewati, Tutup, penanda langkah, dan tombol
 *     "Ulangi tur" di akhir + via event window 'smpn1:tour'.
 */

type TourStep = {
  target: string;
  title: string;
  desc: string;
  /** Langkah hanya penjelasan (tidak menunggu ketukan elemen). */
  infoOnly?: boolean;
};

const STEPS: TourStep[] = [
  { target: 'menu', title: 'Menu navigasi', desc: 'Semua modul ada di sini: konten, layanan, akademik, perpustakaan, operasional, dan sistem. Coba ketuk tombol menu ini untuk membukanya.' },
  { target: 'nav', title: 'Daftar modul', desc: 'Di layar lebar, seluruh modul tampil pada panel kiri ini. Ketuk salah satu menu untuk mencobanya, tur akan lanjut otomatis.', infoOnly: true },
  { target: 'search', title: 'Pencarian menu', desc: 'Gunakan tombol ini (atau Ctrl + K) untuk melompat cepat ke menu yang Anda butuhkan.' },
  { target: 'bell', title: 'Notifikasi', desc: 'Pemberitahuan tugas, antrean moderasi, dan siaran admin muncul di lonceng ini. Ketuk untuk membuka panel notifikasi.' },
  { target: 'help', title: 'Tombol bantuan', desc: 'Tombol “?” membuka Panduan bergambar kapan pun Anda membutuhkannya. Panduan juga berisi tombol untuk mengulang tur ini.' },
  { target: 'account', title: 'Akun Anda', desc: 'Lihat peran, buka portal, atau keluar dari akun di menu ini. Langkah berbahaya seperti menghapus atau menerbitkan data hanya dijelaskan, tidak dijalankan dari tur.', infoOnly: true },
];

export const TOUR_KEY = 'smpn1_admin_tour_v2';

const GAP = 8; // jarak sorotan di sekeliling elemen

export default function AdminTour() {
  const navigate = useNavigate();
  const [step, setStep] = useState(-1);
  const [rect, setRect] = useState<{ top: number; left: number; width: number; height: number } | null>(null);
  const advanceTimer = useRef<number | null>(null);
  const stepRef = useRef(-1);
  stepRef.current = step;

  const finish = useCallback(() => {
    setStep(-1);
    setRect(null);
    if (advanceTimer.current) {
      window.clearTimeout(advanceTimer.current);
      advanceTimer.current = null;
    }
    try {
      localStorage.setItem(TOUR_KEY, '1');
    } catch {
      /* ignore */
    }
  }, []);

  const start = useCallback(() => {
    try {
      localStorage.removeItem(TOUR_KEY);
    } catch {
      /* ignore */
    }
    setStep(0);
  }, []);

  // Mulai otomatis sekali untuk pengguna baru + dengarkan event "Ulangi tur".
  useEffect(() => {
    try {
      if (!localStorage.getItem(TOUR_KEY)) {
        const t = setTimeout(() => setStep(0), 900);
        return () => clearTimeout(t);
      }
    } catch {
      /* ignore */
    }
    const handler = () => start();
    window.addEventListener('smpn1:tour', handler);
    return () => window.removeEventListener('smpn1:tour', handler);
  }, [start]);

  // Selalu pasang listener event (mis. tombol Ulangi di kartu penutup).
  useEffect(() => {
    const handler = () => start();
    window.addEventListener('smpn1:tour', handler);
    return () => window.removeEventListener('smpn1:tour', handler);
  }, [start]);

  const advance = useCallback(() => {
    if (advanceTimer.current) window.clearTimeout(advanceTimer.current);
    advanceTimer.current = window.setTimeout(() => {
      setStep((v) => v + 1);
      advanceTimer.current = null;
    }, 420);
  }, []);

  useEffect(() => {
    if (step < 0) return;
    if (step >= STEPS.length) {
      finish();
      return;
    }
    const s = STEPS[step];
    let target: HTMLElement | null = null;

    const compute = () => {
      const key = s.target;
      let el = document.querySelector(`[data-tour="${key}"]`) as HTMLElement | null;
      // Elemen mungkin tersembunyi (menu mobile tertutup) — fallback ke tombol menu.
      if (el && el.getBoundingClientRect().width === 0 && key !== 'menu') {
        el = (document.querySelector('[data-tour="menu"]') as HTMLElement | null) || el;
      }
      target = el;
      if (!el) {
        setRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      if (r.width === 0) {
        setRect(null);
        return;
      }
      setRect({
        top: Math.max(0, r.top - GAP),
        left: Math.max(0, r.left - GAP),
        width: Math.min(window.innerWidth, r.width + GAP * 2),
        height: r.height + GAP * 2,
      });
    };

    // Gulir otomatis ke elemen, lalu hitung posisi.
    const el0 = document.querySelector(`[data-tour="${s.target}"]`) as HTMLElement | null;
    if (el0 && el0.getBoundingClientRect().width > 0) {
      el0.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else if (s.target === 'nav' || s.target === 'search') {
      const menuBtn = document.querySelector('[data-tour="menu"]') as HTMLElement | null;
      menuBtn?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    compute();
    const iv = window.setInterval(compute, 150);
    window.addEventListener('resize', compute);
    window.addEventListener('scroll', compute, true);

    // Ketukan pada elemen target melanjutkan tur (capture, tidak mencegah aksi).
    const onClick = (e: MouseEvent) => {
      if (stepRef.current < 0 || stepRef.current >= STEPS.length) return;
      const cur = STEPS[stepRef.current];
      if (cur.infoOnly) return;
      const t = e.target as HTMLElement;
      const hit = t.closest?.(`[data-tour="${cur.target}"]`) || t.closest?.('[data-tour]');
      if (hit) advance();
    };
    document.addEventListener('click', onClick, true);

    return () => {
      window.clearInterval(iv);
      window.removeEventListener('resize', compute);
      window.removeEventListener('scroll', compute, true);
      document.removeEventListener('click', onClick, true);
      if (advanceTimer.current) {
        window.clearTimeout(advanceTimer.current);
        advanceTimer.current = null;
      }
    };
  }, [step, advance, finish]);

  const rects = useMemo(() => {
    if (!rect) return null;
    const W = window.innerWidth;
    const H = window.innerHeight;
    const { top, left, width, height } = rect;
    const bottom = Math.min(H, top + height);
    const right = Math.min(W, left + width);
    return [
      { left: 0, top: 0, width: W, height: Math.max(0, top) }, // atas
      { left: 0, top: bottom, width: W, height: Math.max(0, H - bottom) }, // bawah
      { left: 0, top, width: Math.max(0, left), height }, // kiri
      { left: right, top, width: Math.max(0, W - right), height }, // kanan
    ];
  }, [rect]);

  if (step < 0 || step >= STEPS.length) return null;
  const s = STEPS[step];
  const last = step === STEPS.length - 1;

  // Kartu penjelasan diletakkan di sisi yang TIDAK menutupi sorotan:
  // target di paruh bawah layar → kartu di atas; sebaliknya di bawah.
  const cardBelow = rect ? rect.top + rect.height < window.innerHeight * 0.55 : true;

  return (
    <div className="fixed inset-0 z-[94]" role="dialog" aria-modal="true" aria-label="Tur pengguna baru">
      {/* 4 panel gelap: hanya menutupi LUAR kotak target — elemen di tengah tetap bisa diketuk */}
      {rects?.map((r, i) => (
        <div
          key={i}
          className="fixed bg-navy-deep/60 transition-all duration-200"
          style={{ left: r.left, top: r.top, width: r.width, height: r.height, zIndex: 94 }}
          aria-hidden="true"
        />
      ))}
      {rect && (
        <div
          className="tour-ring pointer-events-none"
          style={{ top: rect.top, left: rect.left, width: rect.width, height: rect.height, zIndex: 95 }}
        />
      )}

      <div
        className={cn(
          'absolute inset-x-3 z-[96] mx-auto max-w-md rounded-3xl border border-line bg-white p-5 shadow-[var(--shadow-glass)] sm:inset-x-auto sm:right-6 sm:max-w-sm',
          cardBelow ? 'top-4' : 'bottom-4 sm:bottom-6'
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5" aria-label={`Langkah ${step + 1} dari ${STEPS.length}`}>
            {STEPS.map((_, i) => (
              <span key={i} className={cn('h-1.5 rounded-full transition-all', i === step ? 'w-5 bg-gold' : i < step ? 'w-1.5 bg-academic/60' : 'w-1.5 bg-line')} />
            ))}
          </div>
          <button type="button" onClick={finish} aria-label="Tutup tur" className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-softblue">
            <Icon name="x" className="h-4 w-4" />
          </button>
        </div>
        <h3 className="mt-1.5 font-display text-xl font-bold text-navy">{s.title}</h3>
        <p className="mt-1.5 text-[14px] leading-relaxed text-slate-600">{s.desc}</p>
        {!s.infoOnly && <p className="mt-1.5 text-[12px] font-semibold text-academic">Coba ketuk bagian yang terang — tur lanjut otomatis setelah aksinya.</p>}
        <div className="mt-4 flex items-center justify-between gap-2">
          <button type="button" onClick={finish} className="min-h-11 rounded-xl px-3 text-[13.5px] font-semibold text-slate-500 hover:bg-mist">
            Lewati tur
          </button>
          <div className="flex gap-2">
            {step > 0 && (
              <Button variant="outline" size="sm" onClick={() => setStep((v) => Math.max(0, v - 1))}>
                Kembali
              </Button>
            )}
            <Button size="sm" onClick={() => { if (last) { finish(); navigate('/admin/panduan'); } else setStep((v) => v + 1); }}>
              {last ? 'Selesai' : 'Berikutnya'} <Icon name="arrow-right" className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Tombol kecil untuk mengulang tur (dipasang di halaman Panduan admin). */
export function TourRestartButton({ className }: { className?: string }) {
  const restart = () => {
    try {
      localStorage.removeItem(TOUR_KEY);
    } catch {
      /* ignore */
    }
    window.dispatchEvent(new Event('smpn1:tour'));
  };
  return (
    <Button variant="outline" size="sm" className={className} onClick={restart}>
      <Icon name="refresh" className="h-4 w-4" /> Ulangi tur
    </Button>
  );
}

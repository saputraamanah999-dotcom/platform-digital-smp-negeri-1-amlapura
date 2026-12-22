import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import { cn } from './ui';

const SCALES = [
  { key: 'sm', label: 'A−', value: '93.75%', title: 'Perkecil ukuran huruf' },
  { key: 'md', label: 'A', value: '100%', title: 'Ukuran huruf normal' },
  { key: 'lg', label: 'A+', value: '112.5%', title: 'Perbesar ukuran huruf' },
];

/**
 * Menu Aksesibilitas: ukuran huruf (A−/A/A+), mode gelap, dan pasang aplikasi.
 * Dibuka dari tombol di header (desktop & mobile drawer) dan footer.
 * Pengaturan tersimpan di localStorage dan langsung berlaku di seluruh halaman.
 */
export default function SiteControls({ variant = 'footer' }: { variant?: 'footer' | 'header' }) {
  const [scale, setScale] = useState<string>(() => {
    try {
      return localStorage.getItem('smpn1_font_scale') || 'md';
    } catch {
      return 'md';
    }
  });
  const [installEvent, setInstallEvent] = useState<any>(null);
  const [installed, setInstalled] = useState(false);
  const [dark, setDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('smpn1_theme') === 'dark';
    } catch {
      return false;
    }
  });
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try {
      localStorage.setItem('smpn1_theme', dark ? 'dark' : 'light');
    } catch {
      /* ignore */
    }
  }, [dark]);

  useEffect(() => {
    const found = SCALES.find((s) => s.key === scale) || SCALES[1];
    document.documentElement.style.fontSize = found.value;
    try {
      localStorage.setItem('smpn1_font_scale', found.key);
    } catch {
      /* ignore */
    }
  }, [scale]);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e);
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstallEvent(null);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  // Tutup popover saat klik di luar atau tekan Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const install = async () => {
    if (!installEvent) return;
    installEvent.prompt();
    try {
      await installEvent.userChoice;
    } catch {
      /* ignore */
    }
    setInstallEvent(null);
    setOpen(false);
  };

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="true"
        className={cn(
          variant === 'footer'
            ? 'inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-white/15 px-3 text-[12px] font-semibold text-white/80 transition-colors hover:bg-white/10'
            : 'flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-softblue hover:text-navy'
        )}
        title="Aksesibilitas: ukuran huruf, mode gelap"
      >
        <Icon name="accessibility" className={variant === 'footer' ? 'h-4 w-4' : 'h-[18px] w-[18px]'} />
        {variant === 'footer' && <span>Aksesibilitas</span>}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Menu aksesibilitas"
          className={cn(
            'rise absolute bottom-full z-50 w-[min(92vw,320px)] rounded-2xl border border-line bg-white p-4 shadow-[var(--shadow-glass)]',
            variant === 'footer' ? 'left-0 mb-2' : 'right-0 top-full mt-2'
          )}
        >
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-academic">Aksesibilitas</p>

          {/* Ukuran huruf */}
          <p className="mt-3 text-[12.5px] font-semibold text-navy">Ukuran huruf</p>
          <div className="mt-1.5 flex items-center gap-1.5" role="group" aria-label="Ukuran huruf">
            {SCALES.map((s) => (
              <button
                key={s.key}
                type="button"
                title={s.title}
                aria-label={s.title}
                aria-pressed={scale === s.key}
                onClick={() => setScale(s.key)}
                className={cn(
                  'min-h-10 min-w-11 flex-1 rounded-xl border text-[14px] font-bold transition-colors',
                  scale === s.key ? 'border-academic bg-softblue text-navy' : 'border-line bg-white text-slate-600 hover:bg-mist'
                )}
              >
                {s.label}
              </button>
            ))}
          </div>

          {/* Mode gelap */}
          <label className="mt-3 flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-mist px-3 py-2.5">
            <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-navy">
              <Icon name={dark ? 'sun' : 'moon'} className="h-4 w-4 text-academic" />
              Mode gelap
            </span>
            <span className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors" style={{ backgroundColor: dark ? 'var(--color-academic)' : '#CBD5E1' }}>
              <input type="checkbox" className="sr-only" checked={dark} onChange={(e) => setDark(e.target.checked)} aria-label="Aktifkan mode gelap" />
              <span className={cn('absolute h-5 w-5 rounded-full bg-white shadow transition-all', dark ? 'left-[22px]' : 'left-0.5')} />
            </span>
          </label>

          {installEvent && !installed && (
            <button type="button" onClick={install} className="mt-2.5 flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-gold/40 bg-gold/15 px-3 text-[12.5px] font-semibold text-[#6b5318] hover:bg-gold/25">
              <Icon name="download" className="h-4 w-4" /> Pasang aplikasi (PWA)
            </button>
          )}

          <p className="mt-3 text-[11.5px] leading-relaxed text-muted">Pengaturan tersimpan di perangkat ini dan berlaku otomatis saat Anda kembali.</p>
        </div>
      )}
    </div>
  );
}

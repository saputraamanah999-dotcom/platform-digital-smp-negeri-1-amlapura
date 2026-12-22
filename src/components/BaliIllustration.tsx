import { useEffect, useId, useMemo, useRef } from 'react';

/**
 * Ilustrasi Bali berlapis untuk hero: candi bentar, Gunung Agung, teratai,
 * awan, dan burung. Digambar sebagai SVG vektor (bukan foto internet) sehingga
 * tidak mengarang foto ruangan sekolah. Setiap lapis bergerak halus (paralaks)
 * dan menghormati preferensi "reduce motion".
 *
 * Lapisan ditandai data-depth (0 = statis, lebih besar = bergerak lebih jauh).
 */

type Props = {
  /** Aktifkan paralaks (default true; otomatis mati saat reduce motion). */
  parallax?: boolean;
  className?: string;
};

const NAVY_900 = '#081C33';
const NAVY_800 = '#0A2038';
const NAVY_700 = '#12355B';
const NAVY_600 = '#1A4A78';
const NAVY_500 = '#24558A';
const SKY = '#3BA7E0';
const GOLD = '#E8B923';
const CREAM = '#FFF7E6';

export default function BaliIllustration({ parallax = true, className }: Props) {
  const uid = useId().replace(/[:]/g, '');
  const rootRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    []
  );

  // Paralaks halus mengikuti scroll hero (translateY/scale kecil, GPU friendly).
  useEffect(() => {
    if (!parallax || reduceMotion) return;
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const root = rootRef.current;
        if (!root) return;
        const rect = root.getBoundingClientRect();
        const progress = Math.min(1, Math.max(0, (window.innerHeight - rect.top) / (window.innerHeight + rect.height)));
        root.querySelectorAll<HTMLElement>('[data-depth]').forEach((el) => {
          const depth = Number(el.dataset.depth || 0);
          el.style.transform = `translate3d(0, ${(0.5 - progress) * depth * 14}px, 0) scale(${1 + progress * depth * 0.012})`;
        });
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [parallax, reduceMotion]);

  return (
    <div ref={rootRef} className={className} aria-hidden="true">
      <svg viewBox="0 0 1200 760" preserveAspectRatio="xMidYMax slice" className="h-full w-full">
        <defs>
          <linearGradient id={`mtn-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={NAVY_600} />
            <stop offset="100%" stopColor={NAVY_800} />
          </linearGradient>
          <linearGradient id={`mtn2-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={NAVY_500} />
            <stop offset="100%" stopColor={NAVY_700} />
          </linearGradient>
          <linearGradient id={`gate-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={NAVY_800} />
            <stop offset="100%" stopColor={NAVY_900} />
          </linearGradient>
          <radialGradient id={`sun-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={GOLD} stopOpacity="0.55" />
            <stop offset="60%" stopColor={GOLD} stopOpacity="0.16" />
            <stop offset="100%" stopColor={GOLD} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`glow-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={CREAM} stopOpacity="0.9" />
            <stop offset="100%" stopColor={CREAM} stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Lapis 0 — glow matahari di belakang Gunung Agung */}
        <g data-depth="0.15">
          <circle cx="880" cy="300" r="230" fill={`url(#sun-${uid})`} />
        </g>

        {/* Lapis 1 — awan jauh */}
        <g data-depth="0.35" fill="#FFFFFF" opacity="0.10">
          <ellipse cx="180" cy="120" rx="150" ry="20" />
          <ellipse cx="640" cy="90" rx="120" ry="16" />
          <ellipse cx="1020" cy="150" rx="170" ry="22" />
        </g>

        {/* Lapis 2 — Gunung Agung (kanan) + perbukitan (kiri) */}
        <g data-depth="0.55">
          <path d="M520 560 C610 540 680 380 810 300 C850 275 880 262 920 262 C960 262 990 280 1030 320 C1100 385 1160 480 1200 560 Z" fill={`url(#mtn-${uid})`} />
          <path d="M920 262 C945 268 965 285 1000 318 L960 350 L895 305 Z" fill="#FFFFFF" opacity="0.14" />
          <path d="M0 560 C120 520 200 470 300 480 C400 490 470 530 560 560 Z" fill={`url(#mtn2-${uid})`} opacity="0.85" />
        </g>

        {/* Lapis 3 — awan tengah */}
        <g data-depth="0.7" fill="#FFFFFF" opacity="0.14">
          <ellipse cx="380" cy="330" rx="130" ry="18" />
          <ellipse cx="950" cy="220" rx="110" ry="15" />
        </g>

        {/* Lapis 4 — candi bentar (gerbang terbelah) */}
        <g data-depth="0.9">
          {/* tiang kiri */}
          <path d="M470 760 L470 480 C470 452 480 430 494 414 L500 405 L506 414 C520 430 530 452 530 480 L530 760 Z" fill={`url(#gate-${uid})`} />
          {/* tiang kanan */}
          <path d="M670 760 L670 480 C670 452 680 430 694 414 L700 405 L706 414 C720 430 730 452 730 480 L730 760 Z" fill={`url(#gate-${uid})`} />
          {/* tingkok sisi kiri */}
          <path d="M430 760 L430 700 L470 700 L470 760 Z" fill={NAVY_900} opacity="0.9" />
          <path d="M400 760 L400 720 L430 720 L430 760 Z" fill={NAVY_900} opacity="0.75" />
          {/* tingkok sisi kanan */}
          <path d="M730 760 L730 700 L770 700 L770 760 Z" fill={NAVY_900} opacity="0.9" />
          <path d="M770 760 L770 720 L800 720 L800 760 Z" fill={NAVY_900} opacity="0.75" />
          {/* ornamen emas di puncak */}
          <g fill={GOLD} opacity="0.85">
            <path d="M500 405 L494 396 L500 387 L506 396 Z" />
            <path d="M700 405 L694 396 L700 387 L706 396 Z" />
          </g>
        </g>

        {/* Lapis 5 — burung */}
        <g data-depth="1.05" stroke={CREAM} strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.5">
          <path d="M700 200 q8 -8 16 0 q8 -8 16 0" />
          <path d="M760 240 q6 -6 12 0 q6 -6 12 0" />
        </g>

        {/* Lapis 6 — tanah berundak + teratai depan */}
        <g data-depth="1.2">
          <path d="M0 760 L0 700 C200 690 420 680 600 680 C780 680 1000 690 1200 700 L1200 760 Z" fill={NAVY_900} />
          {/* garis undakan */}
          <g stroke={NAVY_600} strokeWidth="2" opacity="0.5">
            <path d="M0 716 C200 706 420 698 600 698 C780 698 1000 706 1200 716" fill="none" />
            <path d="M0 736 C200 726 420 718 600 718 C780 718 1000 726 1200 736" fill="none" />
          </g>
          {/* bunga teratai */}
          <g transform="translate(150 706)">
            <path d="M0 0 C-10 -6 -22 -6 -30 0 C-22 -2 -10 -2 0 0 Z" fill={GOLD} opacity="0.5" />
            <path d="M0 0 C10 -6 22 -6 30 0 C22 -2 10 -2 0 0 Z" fill={GOLD} opacity="0.5" />
            <path d="M0 0 C-6 -14 -6 -26 0 -36 C6 -26 6 -14 0 0 Z" fill={CREAM} opacity="0.8" />
            <path d="M0 0 C-14 -8 -24 -10 -34 -8 C-24 -2 -12 0 0 0 Z" fill="#F6DFA0" opacity="0.85" />
            <path d="M0 0 C14 -8 24 -10 34 -8 C24 -2 12 0 0 0 Z" fill="#F6DFA0" opacity="0.85" />
          </g>
          <g transform="translate(1040 712) scale(0.8)">
            <path d="M0 0 C-6 -14 -6 -26 0 -36 C6 -26 6 -14 0 0 Z" fill={CREAM} opacity="0.75" />
            <path d="M0 0 C-14 -8 -24 -10 -34 -8 C-24 -2 -12 0 0 0 Z" fill="#F6DFA0" opacity="0.8" />
            <path d="M0 0 C14 -8 24 -10 34 -8 C24 -2 12 0 0 0 Z" fill="#F6DFA0" opacity="0.8" />
          </g>
          {/* cahaya halus di atas undakan */}
          <rect x="0" y="676" width="1200" height="8" fill={`url(#glow-${uid})`} opacity="0.5" />
        </g>

        {/* Lapis 7 — hint langit biru */}
        <g data-depth="0.25" opacity="0.16" fill={SKY}>
          <circle cx="90" cy="200" r="5" />
          <circle cx="1180" cy="110" r="6" />
          <circle cx="300" cy="60" r="4" />
        </g>
      </svg>
    </div>
  );
}

/** Motif pinggiran Bali (candrasa/undakan) untuk sambungan hero → bagian berikutnya. */
export function BaliEdge({ flip = false, className }: { flip?: boolean; className?: string }) {
  const uid = useId().replace(/[:]/g, '');
  return (
    <svg
      viewBox="0 0 120 28"
      preserveAspectRatio="none"
      className={className}
      aria-hidden="true"
      style={flip ? { transform: 'scaleY(-1)' } : undefined}
    >
      <defs>
        <pattern id={`edge-${uid}`} width="12" height="28" patternUnits="userSpaceOnUse">
          <path d="M0 28 L0 18 L3 14 L6 18 L9 14 L12 18 L12 28 Z" fill="currentColor" opacity="0.9" />
          <circle cx="6" cy="9" r="2" fill="currentColor" opacity="0.65" />
          <circle cx="0" cy="5" r="1.4" fill="currentColor" opacity="0.45" />
          <circle cx="12" cy="5" r="1.4" fill="currentColor" opacity="0.45" />
        </pattern>
      </defs>
      <rect width="120" height="28" fill={`url(#edge-${uid})`} />
    </svg>
  );
}

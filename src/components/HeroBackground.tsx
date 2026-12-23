import { cn } from './ui';

/**
 * HeroBackground — latar bagian atas (hero) sesuai inventaris Prompt Induk §4.
 * Prioritas: foto slide hero (hero_slides.image_url, diunggah lewat
 * Admin → Slider Beranda) → foto latar global (settings.hero_background_url)
 * → gradasi biru laut bersih tanpa efek cahaya radial (temuan Impeccable).
 * Foto diberi animasi Ken Burns halus; CSS menghormati prefers-reduced-motion.
 */
export default function HeroBackground({
  imageUrl,
  alt = '',
  className,
}: {
  imageUrl?: string | null;
  alt?: string;
  className?: string;
}) {
  if (imageUrl && imageUrl.trim()) {
    return (
      <img
        key={imageUrl}
        src={imageUrl}
        alt={alt || 'Foto latar hero sekolah'}
        className={cn('hero-photo absolute inset-0 h-full w-full object-cover', className)}
        loading="eager"
        decoding="async"
      />
    );
  }
  return (
    <div
      aria-hidden="true"
      className={cn('absolute inset-0 bg-[linear-gradient(118deg,#0A2038_0%,#12355B_48%,#1A4A78_100%)]', className)}
    />
  );
}

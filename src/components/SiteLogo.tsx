import { useSite } from '../contexts/SiteContext';
import { cn } from './ui';

/**
 * School logo. Uses the official file configured in Pengaturan → `logo_url`
 * (uploaded by the school through Media Manager). Until that file exists, the
 * clearly-labelled placeholder mark is shown — no fabricated logo.
 */
export default function SiteLogo({ className = 'h-11 w-11', alt }: { className?: string; alt?: string }) {
  const { settings } = useSite();
  const logo = (settings.logo_url || '').trim();
  const isOfficial = !!logo;
  return (
    <img
      src={isOfficial ? logo : '/logo-placeholder.svg'}
      alt={alt || (isOfficial ? 'Logo resmi SMP Negeri 1 Amlapura' : 'Logo placeholder SMP Negeri 1 Amlapura — logo resmi menunggu diunggah sekolah')}
      className={cn('shrink-0 object-contain', className)}
      draggable={false}
    />
  );
}

import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSite, type MenuItem } from '../contexts/SiteContext';
import Icon from './Icon';
import AnnouncementCenter from './AnnouncementCenter';
import SiteLogo from './SiteLogo';
import ContentProtection from './ContentProtection';
import SiteControls from './SiteControls';
import { Avatar, Button, cn, Input, Modal } from './ui';
import { startSession, track } from '../lib/analytics';
import { getSocialLinks, schoolCoords, directionsUrl } from '../lib/social';
import ScrollFx from './ScrollFx';

const navCls = (active: boolean) =>
  cn('inline-flex items-center gap-1 whitespace-nowrap rounded-xl px-2 py-2 text-[13px] font-semibold transition-colors 2xl:px-2.5', active ? 'bg-softblue text-navy' : 'text-slate-600 hover:bg-softblue/70 hover:text-navy');

function DesktopNavItem({ item, children, open, setOpen, pathname }: { item: MenuItem; children: MenuItem[]; open: number | null; setOpen: (id: number | null) => void; pathname: string }) {
  const active = pathname === item.url || (item.url !== '/' && pathname.startsWith(item.url.split('#')[0]));
  if (!children.length) {
    return (
      <Link to={item.url} className={navCls(active)}>
        {item.label}
      </Link>
    );
  }
  const wide = children.length > 4;
  return (
    <div className="relative" onMouseEnter={() => setOpen(item.id)} onMouseLeave={() => setOpen(null)}>
      <button type="button" className={navCls(active)} aria-expanded={open === item.id} aria-haspopup="true" onClick={() => setOpen(open === item.id ? null : item.id)}>
        {item.label}
        <Icon name="chevron-down" className={cn('h-3.5 w-3.5 transition-transform', open === item.id && 'rotate-180')} />
      </button>
      {open === item.id && (
        <div className="absolute left-1/2 top-full z-50 -translate-x-1/2 pt-3">
          <div className={cn('rise rounded-3xl border border-white/70 bg-white/95 p-2.5 shadow-[var(--shadow-glass)] backdrop-blur-xl', wide ? 'w-[min(92vw,620px)]' : 'w-[280px]')}>
            <div className={cn('grid gap-0.5', wide && 'sm:grid-cols-2')}>
              {children.map((c) => (
                <Link key={c.id} to={c.url} onClick={() => setOpen(null)} className="group flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors hover:bg-softblue">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-softblue text-academic transition-colors group-hover:bg-navy group-hover:text-white">
                    <Icon name={c.icon} className="h-4 w-4" />
                  </span>
                  <span className="text-sm font-semibold leading-snug text-navy">{c.label}</span>
                </Link>
              ))}
            </div>
            <Link to={item.url} onClick={() => setOpen(null)} className="mt-2 flex items-center justify-between rounded-2xl bg-mist px-4 py-2.5 text-[13px] font-semibold text-academic hover:bg-softblue">
              Buka halaman {item.label} <Icon name="arrow-right" className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export default function PublicLayout() {
  const { settings, menus, banners, settingsError, refresh } = useSite();
  const { user, me, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [openMenu, setOpenMenu] = useState<number | null>(null);
  const [drawer, setDrawer] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState<number | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [q, setQ] = useState('');

  const topItems = useMemo(() => menus.filter((m) => !m.parent_id).sort((a, b) => a.sort_order - b.sort_order), [menus]);
  const childrenOf = (id: number) => menus.filter((m) => m.parent_id === id).sort((a, b) => a.sort_order - b.sort_order);

  useEffect(() => {
    setDrawer(false);
    setOpenMenu(null);
    if (location.hash) {
      setTimeout(() => document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [location.pathname, location.hash]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setDrawer(false);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    document.body.style.overflow = drawer ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [drawer]);

  useEffect(() => {
    startSession();
    track('page_view');
  }, [location.pathname]);

  // Scroll-reveal: elements with [data-reveal] fade/slide in once when they enter the viewport.
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { (e.target as HTMLElement).setAttribute('data-in', 'true'); io.unobserve(e.target); } }),
      { threshold: 0.08, rootMargin: '0px 0px -36px 0px' }
    );
    const scan = () => document.querySelectorAll('[data-reveal]:not([data-in])').forEach((el) => io.observe(el));
    scan();
    const main = document.querySelector('main');
    const mo = new MutationObserver(() => scan());
    if (main) mo.observe(main, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); };
  }, [location.pathname]);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const term = q.trim();
    if (term.length < 2) return;
    track('search', { search_term: term });
    setSearchOpen(false);
    navigate(`/cari?q=${encodeURIComponent(term)}`);
  };

  const portalTarget = me?.isStaff ? '/admin' : '/portal';
  const portalLabel = me?.isStaff ? 'Admin' : 'Portal';
  // Media sosial: satu sumber data untuk strip header, menu HP, footer, dan Kontak.
  const socials = getSocialLinks(settings);
  const coords = schoolCoords(settings);

  return (
    <div className="flex min-h-screen flex-col">
      <ScrollFx />
      {/* Pemberitahuan gagal muat pengaturan + tombol Coba lagi (bukan skeleton terus-menerus) */}
      {settingsError && (
        <div role="alert" className="flex flex-wrap items-center justify-center gap-3 bg-rose/10 px-4 py-2 text-center text-[12.5px] font-semibold text-rose">
          <span>{settingsError}</span>
          <Button variant="outline" size="sm" onClick={refresh}><Icon name="refresh" className="h-3.5 w-3.5" /> Coba lagi</Button>
        </div>
      )}

      {/* Utility strip */}
      <div className="hidden bg-navy-deep text-white/80 sm:block">
        <div className="container-school flex h-9 items-center justify-between text-[12px] font-medium">
          <span className="inline-flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-gold" /> Situs resmi {settings.school_name || 'SMP NEGERI 1 AMLAPURA'}
          </span>
          <div className="flex items-center gap-5">
            {socials.map((s) => (
              <a key={s.key} href={s.url} target="_blank" rel="noopener noreferrer" aria-label={s.aria} title={s.label} className="transition-colors hover:text-white">
                <Icon name={s.icon} className="h-4 w-4" />
              </a>
            ))}
            <Link to="/data-sekolah" className="transition-colors hover:text-white">Data Sekolah</Link>
            <Link to="/informasi/ppid" className="transition-colors hover:text-white">PPID</Link>
            <Link to="/informasi/pengaduan" className="transition-colors hover:text-white">Pengaduan</Link>
            <Link to="/kontak" className="transition-colors hover:text-white">Kontak</Link>
            <a href="/api/sitemap" target="_blank" rel="noreferrer" className="transition-colors hover:text-white">Peta Situs</a>
          </div>
        </div>
      </div>

      {/* Announcement surfaces: alert bar, banner, ticker, floating card, popup (managed in Admin → Banner & Popup) */}
      <AnnouncementCenter items={banners} />

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-line bg-white shadow-[0_2px_10px_-6px_rgba(16,43,80,0.25)]">
        <div className="container-school flex h-[68px] items-center gap-2 sm:gap-3">
          <Link to="/" className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3 xl:flex-none" aria-label="Beranda SMP Negeri 1 Amlapura">
            <SiteLogo className="h-10 w-10 sm:h-11 sm:w-11" />
            <span className="min-w-0 leading-[1.12]">
              <span className="block break-words text-[13px] font-extrabold tracking-tight text-navy sm:text-[15.5px] xl:text-[16px]">{settings.school_name || 'SMP NEGERI 1 AMLAPURA'}</span>
              <span className="mt-0.5 block truncate text-[10.5px] font-bold uppercase tracking-[0.14em] text-academic sm:text-[11.5px]">{settings.motto ? `Portal Resmi · ${settings.motto}` : 'Portal Resmi Sekolah'}</span>
            </span>
          </Link>

          <nav className="ml-auto hidden items-center gap-0.5 xl:flex" aria-label="Navigasi utama">
            {topItems.map((item) => (
              <DesktopNavItem key={item.id} item={item} children={childrenOf(item.id)} open={openMenu} setOpen={setOpenMenu} pathname={location.pathname} />
            ))}
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-1.5 xl:ml-2">
            <SiteControls variant="header" />
            <button type="button" onClick={() => setSearchOpen(true)} aria-label="Cari di situs" className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-softblue hover:text-navy">
              <Icon name="search" className="h-[18px] w-[18px]" />
            </button>
            {user ? (
              <Link to={portalTarget} className="hidden items-center gap-2 rounded-xl border border-line bg-white py-1.5 pl-1.5 pr-3.5 transition-colors hover:border-academic/40 sm:inline-flex">
                <Avatar name={me?.profile?.full_name} src={me?.profile?.avatar_url} size="sm" className="h-8 w-8 rounded-lg" />
                <span className="text-[13px] font-semibold text-navy">{portalLabel}</span>
              </Link>
            ) : (
              <Link to="/login" className="hidden h-11 items-center gap-1.5 rounded-xl bg-navy px-3.5 text-[13px] font-semibold text-white transition-colors hover:bg-royal sm:inline-flex" aria-label="Masuk ke Portal atau Login">
                <Icon name="lock" className="h-4 w-4" /> Portal
              </Link>
            )}
            <button type="button" onClick={() => setDrawer(true)} aria-label="Buka menu navigasi" aria-expanded={drawer} className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-white text-navy xl:hidden">
              <Icon name="menu" className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile drawer */}
      {drawer && (
        <div className="fixed inset-0 z-[70] xl:hidden" role="dialog" aria-modal="true" aria-label="Menu navigasi">
          <div className="absolute inset-0 bg-navy-deep/50 backdrop-blur-sm" onClick={() => setDrawer(false)} />
          <aside className="absolute right-0 top-0 flex h-full w-[88%] max-w-sm flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div className="flex min-w-0 items-center gap-2.5">
                <SiteLogo className="h-9 w-9" />
                <span className="truncate text-sm font-extrabold text-navy">{settings.school_name || 'SMP NEGERI 1 AMLAPURA'}</span>
              </div>
              <button type="button" onClick={() => setDrawer(false)} aria-label="Tutup menu" className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-softblue hover:text-navy">
                <Icon name="x" className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-4 py-4" aria-label="Navigasi mobile">
              <ul className="space-y-1">
                {topItems.map((item) => {
                  const kids = childrenOf(item.id);
                  const isOpen = drawerOpen === item.id;
                  return (
                    <li key={item.id}>
                      <div className="flex items-center gap-1">
                        <Link to={item.url} className="flex flex-1 items-center gap-3 rounded-xl px-3 py-3 text-[15px] font-semibold text-navy hover:bg-softblue">
                          <Icon name={item.icon} className="h-[18px] w-[18px] text-academic" /> {item.label}
                        </Link>
                        {kids.length > 0 && (
                          <button type="button" onClick={() => setDrawerOpen(isOpen ? null : item.id)} aria-expanded={isOpen} aria-label={`Submenu ${item.label}`} className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-softblue">
                            <Icon name="chevron-down" className={cn('h-4 w-4 transition-transform', isOpen && 'rotate-180')} />
                          </button>
                        )}
                      </div>
                      {kids.length > 0 && isOpen && (
                        <ul className="ml-4 mt-1 space-y-0.5 border-l border-line pl-3">
                          {kids.map((c) => (
                            <li key={c.id}>
                              <Link to={c.url} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-softblue hover:text-navy">
                                <Icon name={c.icon} className="h-4 w-4 text-academic/80" /> {c.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>

              <div className="mt-5 rounded-2xl border border-line bg-mist/60 p-2">
                <p className="px-3 pb-1 pt-2 text-[12px] font-bold uppercase tracking-[0.16em] text-academic">Tautan Cepat</p>
                <ul className="space-y-0.5">
                  {[
                    { to: '/data-sekolah', icon: 'database', label: 'Data Sekolah' },
                    { to: '/kalender', icon: 'calendar-days', label: 'Kalender Kegiatan' },
                    { to: '/ulasan', icon: 'star', label: 'Ulasan & Bintang' },
                    { to: '/alumni', icon: 'graduation-cap', label: 'Direktori Alumni' },
                    { to: '/barang-hilang', icon: 'inbox', label: 'Barang Hilang & Temuan' },
                    { to: '/informasi/ppid', icon: 'file-search', label: 'PPID' },
                    { to: '/informasi/pengaduan', icon: 'message-square-warning', label: 'Pengaduan' },
                    { to: '/kontak', icon: 'mail', label: 'Kontak' },
                  ].map((l) => (
                    <li key={l.to}>
                      <Link to={l.to} className="flex min-h-11 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-white hover:text-navy">
                        <Icon name={l.icon} className="h-4 w-4 text-academic/80" /> {l.label}
                      </Link>
                    </li>
                  ))}
                  <li>
                    <a href="/api/sitemap" target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-white hover:text-navy">
                      <Icon name="globe" className="h-4 w-4 text-academic/80" /> Peta Situs
                    </a>
                  </li>
                </ul>
              </div>
              {socials.length > 0 && (
                <div className="mt-3 flex items-center justify-center gap-1.5">
                  {socials.map((s) => (
                    <a key={s.key} href={s.url} target="_blank" rel="noopener noreferrer" aria-label={s.aria} title={s.label} className="flex h-10 w-10 items-center justify-center rounded-xl border border-line text-slate-500 transition-colors hover:bg-softblue hover:text-navy">
                      <Icon name={s.icon} className="h-4 w-4" />
                    </a>
                  ))}
                </div>
              )}
              <p className="mt-4 flex items-center justify-center gap-2 px-3 text-center text-[11.5px] font-semibold text-muted">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold" /> Situs resmi {settings.school_name || 'SMP NEGERI 1 AMLAPURA'}
              </p>
            </nav>
            <div className="space-y-2 border-t border-line p-4 safe-bottom">
              {user ? (
                <>
                  <Link to={portalTarget} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-navy text-sm font-semibold text-white">
                    <Icon name="dashboard" className="h-4 w-4" /> Buka {portalLabel}
                  </Link>
                  <Button variant="outline" className="w-full" onClick={() => { void signOut(); setDrawer(false); }}>
                    <Icon name="log-out" className="h-4 w-4" /> Keluar
                  </Button>
                </>
              ) : (
                <Link to="/login" className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-navy text-sm font-semibold text-white">
                  <Icon name="lock" className="h-4 w-4" /> Masuk Portal / Login
                </Link>
              )}
              <p className="pt-1 text-center text-[11px] text-muted">Situs resmi {settings.school_name || 'SMP NEGERI 1 AMLAPURA'}</p>
            </div>
          </aside>
        </div>
      )}

      {/* Search modal */}
      <Modal open={searchOpen} onClose={() => setSearchOpen(false)} title="Pencarian" description="Cari berita, halaman, pengumuman, agenda, buku, layanan, dan karya siswa." size="md">
        <form onSubmit={submitSearch} className="space-y-4">
          <div className="flex gap-2">
            <Input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Contoh: perpustakaan, pengumuman, SPMB" aria-label="Kata kunci pencarian" />
            <Button type="submit" disabled={q.trim().length < 2}>
              <Icon name="search" className="h-4 w-4" /> Cari
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {['pengumuman', 'agenda', 'perpustakaan', 'mading', 'SPMB'].map((s) => (
              <button key={s} type="button" onClick={() => setQ(s)} className="rounded-full border border-line bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-academic/40 hover:text-navy">
                {s}
              </button>
            ))}
          </div>
        </form>
      </Modal>

      <ContentProtection enabled={settings.protect_content === 'true'} />
      <main key={location.pathname} className="page-enter flex-1 pb-32 md:pb-0">
        <Outlet />
      </main>

      {/* Footer — dikelompokkan: Identitas, Profil, Informasi, Layanan, Kontak. Di HP: 2 kolom. */}
      <footer className="relative overflow-hidden bg-navy-deep text-white/70">
        <div className="container-school relative pb-28 pt-14 md:pb-14">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.25fr_0.72fr_0.72fr_0.72fr_1.05fr]">
            {/* Identitas */}
            <div className="min-w-0">
              <div className="flex items-center gap-3">
                <SiteLogo className="h-12 w-12" />
                <div className="min-w-0">
                  <p className="text-base font-extrabold tracking-tight text-white">{settings.school_name || 'SMP NEGERI 1 AMLAPURA'}</p>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">{settings.motto || 'Portal Resmi Sekolah'}</p>
                </div>
              </div>
              <p className="mt-4 max-w-sm text-sm leading-relaxed">{settings.footer_description || 'Platform digital resmi sekolah: informasi, layanan publik, dan portal warga sekolah.'}</p>
              <dl className="mt-4 space-y-1.5 text-[12.5px] text-white/55">
                <div className="flex gap-2"><dt className="shrink-0 font-semibold text-white/70">NPSN</dt><dd>{settings.npsn || '50102776'}</dd></div>
                <div className="flex gap-2"><dt className="shrink-0 font-semibold text-white/70">Akreditasi</dt><dd>{settings.accreditation || 'A'} (BAN-S/M)</dd></div>
                <div className="flex gap-2"><dt className="shrink-0 font-semibold text-white/70">Status</dt><dd>SMP Negeri — Pemerintah Daerah</dd></div>
              </dl>
            </div>

            {/* Profil — hanya tautan yang halamannya benar-benar ada */}
            <nav aria-label="Profil footer" className="min-w-0">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.18em] text-gold">Profil</h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li><Link to="/profil" className="transition-colors hover:text-white">Tentang Sekolah</Link></li>
                <li><Link to="/warga-sekolah" className="transition-colors hover:text-white">Guru &amp; Staf</Link></li>
                <li><Link to="/akademik" className="transition-colors hover:text-white">Fasilitas &amp; Program</Link></li>
                <li><Link to="/osis" className="transition-colors hover:text-white">OSIS</Link></li>
                <li><Link to="/data-sekolah" className="transition-colors hover:text-white">Data Sekolah</Link></li>
              </ul>
            </nav>

            {/* Informasi */}
            <nav aria-label="Informasi footer" className="min-w-0">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.18em] text-gold">Informasi</h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li><Link to="/berita" className="transition-colors hover:text-white">Berita</Link></li>
                <li><Link to="/informasi/pengumuman" className="transition-colors hover:text-white">Pengumuman</Link></li>
                <li><Link to="/akademik#agenda" className="transition-colors hover:text-white">Agenda</Link></li>
                <li><Link to="/galeri" className="transition-colors hover:text-white">Galeri</Link></li>
                <li><Link to="/mading" className="transition-colors hover:text-white">Mading Digital</Link></li>
              </ul>
            </nav>

            {/* Layanan */}
            <nav aria-label="Layanan footer" className="min-w-0">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.18em] text-gold">Layanan</h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li><Link to="/spmb" className="hover:text-white">SPMB / PPDB</Link></li>
                <li><Link to="/perpustakaan" className="hover:text-white">Perpustakaan</Link></li>
                <li><Link to="/informasi/download" className="hover:text-white">Download Center</Link></li>
                <li><Link to="/kalender" className="hover:text-white">Kalender Kegiatan</Link></li>
                <li><Link to="/ulasan" className="hover:text-white">Ulasan & Bintang</Link></li>
                <li><Link to="/alumni" className="hover:text-white">Direktori Alumni</Link></li>
                <li><Link to="/barang-hilang" className="hover:text-white">Barang Hilang & Temuan</Link></li>
                <li><Link to="/informasi/pengaduan" className="hover:text-white">Pengaduan</Link></li>
                <li><Link to="/informasi/ppid" className="hover:text-white">PPID</Link></li>
              </ul>
            </nav>

            {/* Kontak — kartu kontak + tombol aksi (tanpa URL mentah) */}
            <div className="min-w-0">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.18em] text-gold">Kontak</h3>
              <address className="mt-4 not-italic">
                <ul className="space-y-3 text-sm">
                  {settings.address && <li className="flex gap-2.5"><Icon name="map-pin" className="mt-0.5 h-4 w-4 shrink-0 text-gold" /><span className="break-words">{settings.address}</span></li>}
                  {settings.phone && <li className="flex gap-2.5"><Icon name="phone" className="mt-0.5 h-4 w-4 shrink-0 text-gold" /><span>{settings.phone}</span></li>}
                  {settings.email && <li className="flex gap-2.5"><Icon name="mail" className="mt-0.5 h-4 w-4 shrink-0 text-gold" /><span className="break-all">{settings.email}</span></li>}
                  {settings.office_hours && <li className="flex gap-2.5"><Icon name="clock" className="mt-0.5 h-4 w-4 shrink-0 text-gold" /><span className="break-words">{settings.office_hours}</span></li>}
                  {!settings.address && !settings.phone && !settings.email && !settings.office_hours && (
                    <li className="rounded-2xl border border-white/10 bg-white/5 p-3 text-[13px] leading-relaxed text-white/60">
                      Kontak resmi sedang diperbarui. Sementara itu, gunakan halaman kontak untuk mengirim pesan.
                    </li>
                  )}
                </ul>
                <div className="mt-4 flex flex-wrap gap-2">
                  {settings.phone && (
                    <a href={`tel:${settings.phone.replace(/[^\d+]/g, '')}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/15 px-3 text-[12px] font-semibold text-white/85 transition-colors hover:bg-white/10">
                      <Icon name="phone" className="h-3.5 w-3.5" /> Telepon
                    </a>
                  )}
                  {settings.email && (
                    <a href={`mailto:${settings.email}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/15 px-3 text-[12px] font-semibold text-white/85 transition-colors hover:bg-white/10">
                      <Icon name="mail" className="h-3.5 w-3.5" /> Kirim Email
                    </a>
                  )}
                  <a
                    href={directionsUrl(coords.lat, coords.lng)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Buka petunjuk arah ke lokasi sekolah di Google Maps (tab baru)"
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/15 px-3 text-[12px] font-semibold text-white/85 transition-colors hover:bg-white/10"
                  >
                    <Icon name="navigation" className="h-3.5 w-3.5" /> Petunjuk Arah
                  </a>
                  {settings.whatsapp && (
                    <a href={`https://wa.me/${settings.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/15 px-3 text-[12px] font-semibold text-white/85 transition-colors hover:bg-white/10">
                      <Icon name="message-circle" className="h-3.5 w-3.5" /> WhatsApp
                    </a>
                  )}
                  <Link to="/kontak" className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-gold px-3 text-[12px] font-bold text-navy transition-colors hover:brightness-105">
                    <Icon name="send" className="h-3.5 w-3.5" /> Kirim Pesan
                  </Link>
                </div>
              </address>
              <div className="mt-4 flex gap-2">
                {socials.map((s) => (
                  <a key={s.key} href={s.url} target="_blank" rel="noopener noreferrer" aria-label={s.aria} title={s.label} className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 text-white/85 transition-colors hover:bg-white/10">
                    <Icon name={s.icon} className="h-4 w-4" />
                  </a>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-white/50 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <p className="flex items-center gap-2 font-semibold text-white/80"><span className="h-1.5 w-1.5 rounded-full bg-gold" /> Situs resmi {settings.school_name || 'SMP NEGERI 1 AMLAPURA'}</p>
              <p className="mt-1">© {new Date().getFullYear()} {settings.school_name || 'SMP Negeri 1 Amlapura'}. {settings.watermark || 'Situs resmi sekolah — seluruh hak cipta dilindungi.'}</p>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <Link to="/halaman/kebijakan-privasi" className="hover:text-white">Kebijakan Privasi</Link>
              <Link to="/halaman/tentang-website" className="hover:text-white">Tentang Website</Link>
              <Link to="/informasi/pengaduan" className="hover:text-white">Pengaduan</Link>
              <a href="/api/sitemap" target="_blank" rel="noreferrer" className="hover:text-white">Peta Situs</a>
              <Link to="/login" className="hover:text-white">Login</Link>
            </div>
          </div>
          <div className="mt-5 flex flex-col gap-3 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <SiteControls variant="footer" />
          </div>
        </div>
      </footer>

      {/* Mobile floating bottom navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 md:hidden" aria-label="Navigasi cepat">
        <div className="mx-auto flex max-w-md items-center justify-between gap-1 rounded-2xl border border-white/70 bg-white/85 p-1.5 shadow-[var(--shadow-glass)] backdrop-blur-xl">
          {[
            { to: '/', label: 'Home', icon: 'home', end: true },
            { to: '/berita', label: 'Berita', icon: 'newspaper' },
            { to: '/profil', label: 'Halaman', icon: 'layers' },
            { to: '/mading', label: 'Mading', icon: 'pen-tool' },
            user ? { to: portalTarget, label: me?.isStaff ? 'Admin' : 'Portal', icon: 'user' } : { to: '/login', label: 'Login', icon: 'lock' },
          ].map((it) => (
            <NavLink key={it.to} to={it.to} end={it.end as boolean | undefined} className={({ isActive }) => cn('flex flex-1 flex-col items-center gap-0.5 rounded-xl px-1 py-2 text-[10.5px] font-semibold transition-colors', isActive ? 'bg-navy text-white' : 'text-slate-500 hover:text-navy')}>
              {({ isActive }) => (
                <>
                  <Icon name={it.icon} className={cn('h-[18px] w-[18px]', isActive && 'text-gold')} />
                  {it.label}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}

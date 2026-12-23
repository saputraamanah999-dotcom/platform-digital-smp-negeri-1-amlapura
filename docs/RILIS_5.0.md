# Rilis 5.0 — Perbaikan Bug Produksi + Fitur Baru Lengkap (Full Stack)

Tanggal: 2026-12-23 · Mengikuti Prompt Induk Full-Stack v5 (SMP Negeri 1 Amlapura)

## 1. Bug produksi yang diperbaiki

| Gejala di produksi | Akar masalah | Perbaikan |
|---|---|---|
| `/api/content` → **PGRST205** "Could not find the table 'public.banners'" | Tabel `banners` belum ada di database | Tabel dibuat di `sql/JALANKAN_INI.sql` (A2) |
| `/api/content` → **42703** "column news.reading_time does not exist" | Kode memakai kolom yang belum ada di SQL | `news.reading_time` ditambah (A1), default 2 |
| "column banners.created_at does not exist" | — | Ikut dibuat di definisi tabel (A2) |
| `/api/sitemap` & pencarian → **"Endpoint tidak dikenal: /api/"** | Catch-all lama tidak membaca nama endpoint | Gateway `api/[[...path]].js` kini membaca `req.query.path`; endpoint sitemap/search/analytics/me/notifications/db-wake + **8 endpoint baru** terdaftar di `ROUTES` |
| Situs gagal build (blank) | `SiteContext.tsx` memiliki sintaks rusak (`enus`) | Diperbaiki + polling 60 detik + realtime; `npm run build` lulus 0 error |

## 2. Pembersihan (wajib Prompt Induk §1)

- **Semua script perekam/pelacak pihak ketiga DIHAPUS dari `index.html`**: rrweb session recorder (designarena), page-view beacon ke `designarena.ai`, dan Agon Element Picker (±29 KB). CSP `designarena.ai` juga dibuang. **Inilah "logo AI" yang muncul di samping teks Gratha Jnana.**
- Ikon "sparkles" ber-nuansa-AI di sebelah motto dihapus dari hero dan sambutan.
- Semua efek *radial glow* sorot (hero, footer, PageHero, login, perpustakaan, portal) diganti gradasi bersih — sesuai temuan Impeccable.

## 3. Tampilan & gerak (temuan Impeccable 16 → ditangani)

- **Font**: isi kini **Source Sans 3**, judul tetap **Fraunces** — via paket `@fontsource` (di-bundle Vite ke aset same-origin, aman CSP `font-src 'self'`, tetap tampil offline). Isi 16px, teks fungsi ≥12px (utilitas strip 11,5px→12px; motto 10,5px dengan lantai mobile 12px).
- **Kontras WCAG AA**: label menu-cepat & teks `academic` di mode gelap dinaikkan (`#EAF2FA`, `#8CC4EF`); teks emas di kartu info dinaikkan (`#F3D98C`).
- **Kartu-dalam-kartu** di hero diganti baris definisi bergaris (bukan kartu bertumpuk).
- Teks `text-pretty` pada subtitle hero untuk menghindari kata menggantung ("hari." sendirian).
- Toggle **kontras tinggi**, **ukuran huruf**, **baca nyaring** (speechSynthesis id-ID) di menu Aksesibilitas.
- Animasi: progres baca ScrollFx, reveal bertahap `[data-reveal]`, Ken Burns foto hero — semua mati otomatis pada `prefers-reduced-motion`.

## 4. Fitur baru lengkap (publik + admin + API + SQL + realtime)

| Fitur | Publik | Admin | Tabel |
|---|---|---|---|
| **Ulasan & bintang** — 1 per perangkat (bisa diedit → moderasi ulang), batas 2/IP per 7 hari, hash IP | `/ulasan` + seksi testimoni di beranda | `/admin/services/reviews` | `site_reviews` |
| **Jajak pendapat** — satu suara per perangkat, hasil langsung | widget beranda (`#jajak-pendapat`) | `/admin/services/polls` | `polls`, `poll_options`, `poll_votes` |
| **Komentar berita** — antrean moderasi + filter kata kasar + rate limit | di halaman detail berita | `/admin/services/comments` | `comments` |
| **Reaksi mading** — toggle per perangkat (suka/apresiasi/keren/menginspirasi) | di halaman karya mading | (data di `/api/reactions`) | `reactions` |
| **Barang hilang & temuan** — kontak pelapor tidak tampil publik, klaim lewat TU | `/barang-hilang` | `/admin/services/lost-items` | `lost_items` |
| **Direktori alumni** — tampil setelah verifikasi; email/HP privat | `/alumni` | `/admin/community/alumni` | `alumni` |
| **Buku kegiatan ekskul** — minat siswa + presensi pembina + rekap | (ekskul tetap di `/akademik`) | `/admin/academics/excul`, `/admin/academics/excul-logs` | `extracurricular_members`, `activity_logs` |
| **Konsultasi BK** — slot + pemesanan, privat, tidak masuk analitik | (privat) | `/admin/services/counseling`, `…/counseling-bookings` | `counseling_slots`, `counseling_bookings` |
| **Kalender interaktif** — tampilan bulan WITA, filter, ekspor `.ics` | `/kalender` | agenda dari `/admin/cms/agendas` | `agendas` |
| **Notifikasi & PWA** — izin eksplisit, langganan push tersimpan, pasang aplikasi, SW offline | menu Aksesibilitas | broadcast + `push_subscriptions` | `push_subscriptions` |
| **Dasbor kelengkapan data** — daftar data kosong per modul + tombol menuju formulir | — | `/admin/dashboard-kelengkapan` | membaca tabel ada |
| **Media sosial** — header/menu HP/footer/Kontak + Admin → Brand | seluruh situs | `/admin/brand` (kelompok "sosial") | `site_settings` |

Semua endpoint baru berjalan lewat **satu gateway** `api/[[...path]].js` → total tetap **12 Vercel Function** (batas Hobby). Izin diperiksa di server (`services_queue.manage`, `academics.manage`, `settings.manage`), RLS default-deny tetap aktif, audit log terekam.

## 5. Realtime (Prompt Induk §5)

- Server mengirim sinyal broadcast **`resource X berubah`** setelah setiap simpan/hapus admin (semua resource + fitur baru) lewat `api/_lib/broadcast.js`.
- Klien (`SiteContext` + widget) berlangganan channel `site-updates` (kunci publishable, broadcast — **tanpa** akses baca tabel langsung) dan memuat ulang lewat API.
- **Polling cadangan tetap ada**: pengaturan situs 60 detik, data publik/widget 20 detik — data tidak pernah macet bila realtime gagal.
- Broadcast tidak menimpa formulir yang sedang diketik: pembaruan hanya mengganti daftar/pengaturan.

## 6. Cara pakai (wajib dijalankan pemilik)

1. **Supabase → SQL Editor → jalankan `sql/JALANKAN_INI.sql`** (idempoten, aman diulang, tidak menghapus data). Ini menghapus PGRST205 dan 42703 dalam sekali jalan.
2. Deploy Vercel (push main). Env yang dibutuhkan tetap sama (`NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SECRET_KEY`/`SERVICE_ROLE_KEY`).
3. Isi media sosial di **Admin → Brand → Media Sosial** (Instagram/Facebook/YouTube/TikTok/X), foto latar bagian atas di **Admin → Slider Beranda** (per slide) atau `hero_background_url` di Pengaturan Situs.
4. (Opsional) isi `spmb_countdown_target` (YYYY-MM-DD) untuk mengaktifkan hitung mundur SPMB, dan `push_vapid_public_key` untuk push penuh.

## 7. Jujur: yang belum diuji

- Endpoint baru **belum diuji terhadap database sungguhan** (penulis tidak punya akses SQL langsung) — kolom/tabel mengikuti kode 1:1, tetap jalankan SQL lalu buka setiap menu admin sesuai daftar di atas.
- Push web penuh (VAPID) belum diuji ujung-ke-ujung; tanpa kunci VAPID, izin notifikasi tetap tersimpan dan SW offline tetap bekerja.
- Ekspor `.ics` diuji secara logika, bukan di kalender perangkat nyata.
- Rentang perangkat uji: build lulus; uji manual 360/768/1440px, terang/gelap tetap disarankan setelah deploy.

## 8. Pelengkap inventaris (Prompt Induk §4)

- `components/HeroBackground.tsx` — komponen latar hero (foto slide/latar global/gradasi).
- `components/Reviews.tsx` — seksi ulasan beranda (wrapper dari InteractiveWidgets).
- `components/ScrollFx.tsx` — progres baca + pengamat reveal `[data-reveal]`.
- Endpoint `/api/hero` di gateway — slide hero + pengaturan dalam satu panggilan.
- Hitung mundur SPMB di beranda (`SpmbCountdown`) — hanya tampil bila admin mengisi
  `spmb_countdown_target` (YYYY-MM-DD) di Pengaturan Situs; tanpa data resmi tidak tampil.

## 9. Ukuran bundle

`index-*.js` **398,96 kB (gzip 95,91 kB)** — dari 894,78 kB sebelumnya. Target <500 kB terpenuhi.

# Laporan Rilis 4.2.0 — Brand, Peta, Loading, Footer, Media Sosial, Keamanan Unggahan

Tanggal: 23 Desember 2026 · Berdasarkan: *Prompt_Update_Fitur_SMPN1_Amlapura.pdf* (Tambahan atas Prompt Induk v4.1). Semua isi lama tetap berlaku; tidak ada data dihapus.

## 1. Yang berhasil dikerjakan (otomatis, di kode)

### Lokasi dan petunjuk arah (§1)
- Komponen baru `src/components/SchoolMap.tsx`: **peta Leaflet + OpenStreetMap** dengan atribusi dan `circleMarker` berpopup nama sekolah — dipakai di **bagian Lokasi & Kontak beranda** dan **halaman /kontak** (menggantikan iframe Google Maps).
- Koordinat diambil dari pengaturan admin (`map_lat`/`map_lng`); nilai awal **-8.4336, 115.6114** (Dapodik). Admin mengubahnya di **Admin → Brand Sekolah → Lokasi & Peta**: ketuk peta untuk memindahkan pin, lalu simpan.
- Tombol **Petunjuk Arah** membuka rute Google Maps dari posisi pengunjung ke sekolah (`api=1&destination=…`); website tidak menyimpan lokasi pengunjung (Permissions-Policy tetap menonaktifkan geolocation).
- Peta dimuat *code-split* (chunk `SchoolMap` 44 KB gzip) agar halaman utama tetap ringan.

### Brand sekolah (§2)
- Menu admin baru **Admin → Brand Sekolah** (`/admin/brand`, izin `settings.manage`) dengan 4 tab: Logo & Identitas, Warna Utama, Lokasi & Peta, Media Sosial.
- Unggah logo (JPG saja, otomatis dikompres) → tersimpan ke `site_settings.logo_url`; **logo otomatis dipakai** di header, footer, layar loading, halaman login, admin (SiteLogo), popup (AnnouncementPopupCard), **favicon + apple-touch-icon** (diperbarui SiteContext).
- Nama sekolah, semboyan, dan deskripsi footer diisi sekali; **warna utama** (pemilih warna + 6 preset) diterapkan ke seluruh situs lewat override CSS `--color-gold` (dapat dimatikan), lengkap dengan **pratinjau langsung** header/footer/loading.
- API `site_settings` diperluas: admin dapat **membuat kunci pengaturan baru** (POST) dan kunci tidak bisa diubah setelah dibuat (PUT menghapus `key`); kolom `key` ditambahkan ke daftar kolom yang diizinkan.

### Loading berlogo dan skeleton (§3)
- **Boot loader** inline di `index.html` (logo + cincin emas/biru) muncul sejak HTML pertama; digantikan **BrandLoader** React yang memakai logo resmi dari menu Brand; hilang begitu halaman siap, **batas maksimal 3 detik** (pengaman `setTimeout` di HTML + timer di BrandLoader), menghormati `prefers-reduced-motion`.
- Skeleton sudah menyala di seluruh halaman publik dan admin (Skeleton di ui.tsx dipakai News/Gallery/CorePages/Home/admin).
- **Gagal muat = pesan + tombol "Coba lagi"**: SiteContext kini punya `settingsError` + `refresh()` (banner merah di atas halaman publik), dan seluruh daftar data publik sudah memakai `ErrorState onRetry` (berita, galeri, profil, agenda, beranda).

### Footer peta situs (§4)
- Latar **biru laut gelap** (`bg-navy-deep`), kolom kini persis sesuai prompt: **Identitas** (logo, nama, semboyan, NPSN/akreditasi), **Profil** (Tentang Sekolah, Guru & Staf, Fasilitas & Program, OSIS, Data Sekolah), **Informasi** (Berita, Pengumuman, Agenda, Galeri, Mading), **Layanan** (SPMB, Perpustakaan, Download Center, Pengaduan, PPID), **Kontak** (telepon, email, petunjuk arah, WhatsApp, kirim pesan).
- **Hanya tautan yang halamannya benar-benar ada** (diverifikasi terhadap daftar rute di `App.tsx`).
- Garis bawah: hak cipta tahun berjalan + Kebijakan Privasi; di HP kolom menjadi **2 kolom** dan footer tidak tertutup menu bawah (padding `pb-28`).

### Media sosial (§5)
- Admin mengatur Instagram, Facebook, YouTube, **TikTok, dan X** di Brand → Media Sosial: URL, **urutan** (tombol panah), dan **tampil/sembunyi** (sakelar).
- Satu sumber data `src/lib/social.ts` dipakai di **strip header desktop, menu HP (drawer), footer, dan halaman Kontak**.
- Hanya menerima **alamat https** (`isSafeSocialUrl` di klien & server, diuji unit test), dibuka di tab baru dengan `rel="noopener noreferrer"`, diberi **label aksesibilitas** (`aria-label`, `title`). Yang kosong disembunyikan; tidak ada akun yang dikarang.

### Keamanan unggahan gambar (§6)
- **Hanya JPG/JPEG untuk gambar, maksimal 5 MB** — divalidasi di **SERVER berdasarkan isi berkas** (`api/_lib/imageSecurity.js`: magic bytes FF D8 FF, deteksi PNG/GIF/WEBP/SVG/ZIP/HTML/PHP/EXE). SVG, HTML, PHP, ZIP, dan tipe lain **ditolak**.
- Setiap gambar **dibuat ulang dengan sharp** di server: `rotate()` → `resize(2000, inside)` → `jpeg(85, mozjpeg)` — **EXIF & data GPS ikut dibuang** (diverifikasi: `exif: null`), lalu disimpan dengan **nama acak** `waktu-kode-acak.jpg`.
- Sisi klien ikut memperkuat: semua gambar digambar ulang ke JPG di canvas (metadata hilang) sebelum dikirim, sehingga payload tetap di bawah batas body serverless Vercel (4,5 MB).
- Jalur unggah langsung dari browser **tetap tertutup**: bucket ditulis hanya oleh API dengan izin petugas (Storage RLS dibatasi baca publik pada bucket publik; SQL `03`).
- Berkas **SPMB/formulir disimpan privat** (`private-attachments`) dan hanya dibuka petugas via **signed URL** 120 detik (`GET /api/upload?sign=…`).
- **Batasi jumlah unggahan**: 6 per 10 menit per IP untuk formulir publik, 40 per 10 menit per pengguna untuk petugas.
- **Dokumen Pusat Download hanya PDF dari admin** — folder `dokumen*` mensyaratkan izin `documents.manage`/`settings.manage` dan berkas PDF.

### WAF dan perlindungan lain (§7)
- Di aplikasi (sudah ada + diperkuat): HTTPS, hak akses diperiksa di server, query berparameter (PostgREST), sanitasi teks editor, header keamanan (CSP, HSTS, nosniff, Referrer-Policy, Permissions-Policy + tambahan **X-Frame-Options: SAMEORIGIN**, **frame-ancestors 'self'**, COOP), rate limit login/pengaduan/SPMB/unggah, backup & audit log login/mutasi, pembaruan paket.
- **WAF tingkat hosting: Vercel pada rencana saat ini tidak menyediakan WAF yang dapat diatur sendiri** — tidak dibuat tombol WAF palsu. Panduan jujur cara menyalakan WAF (Cloudflare di depan domain sekolah) ada di `docs/keamanan-waf.md`.

### Uji selesai (§8)
- `npm run build` (tsc + vite) **lolos**; `npm run test:unit` **17/17 lolos** termasuk matriks baru: `.php` yang diganti `.jpg` ditolak, JPG asli diterima, PNG/SVG/HTML/ZIP ditolak, batas 5 MB, MIME & ekstensi, URL sosial hanya https.
- Pengujian sharp nyata: JPG dibuat ulang → 300×200, `exif: null`.
- **Yang masih perlu diuji di HP nyata setelah deploy** (browser nyata, bukan lingkungan build): peta/rute/ikon di ponsel, ganti logo → header/footer/loading ikut berubah, unggah lewat jaringan lambat.

## 2. Yang perlu dilakukan sekali oleh pemilik (tidak bisa dari kode)

1. **Environment Variables di Vercel** (Project → Settings → Environment Variables): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` (nilai sudah dikirim pemilik via pesan; **jangan simpan nilai rahasia di repo**). Kode kini mengenali nama kunci baru (`sb_publishable_…`/`sb_secret_…`) dan nama lama.
2. **Jalankan `sql/00_skema_inti.sql` → `01` → `02` → `03` → `04`** di Supabase SQL Editor (idempoten): 00 membuat 60+ tabel + RLS default-deny + seed peran/pengaturan/menu; 03 menambah kunci Brand/peta/sosial + bucket; 04 menyambungkan akun demo ke profiles/user_roles.
3. **Kunci rahasia yang pernah bocor di percakapan sebaiknya dirotasi** di Supabase (Settings → API) dan token GitHub yang pernah dikirim di chat sebaiknya dibuat ulang (Settings → Developer settings → Tokens).

## 3. Jawaban: perlu Firebase?

**Tidak perlu.** Supabase sudah menangani ketiga kebutuhan: **Auth** (login email/password yang dipakai AuthContext), **Database** (PostgreSQL + RLS), dan **Storage** (4 bucket + signed URL). Menambah Firebase hanya menduplikasi layanan, memperbesar biaya, menambah dua set kunci untuk diamankan, dan memecah data pengguna di dua sistem.

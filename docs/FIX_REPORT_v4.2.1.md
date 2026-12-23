# Laporan Rilis 4.2.1 — Perbaikan Deployment & Optimasi Bundle

Tanggal: 23 Desember 2026 (malam) · Lanjutan `FIX_REPORT_v4.2.md`. Semua perubahan sudah di-push ke `main` dan deployment production **LIVE**.

## 1. Masalah ditemukan: situs belum pernah live

Setelah rilis 4.2.0 dipublikasikan, verifikasi ke Vercel menunjukkan **seluruh 17 deployment proyek ini state ERROR — sejak deployment pertama** (sebelum satu pun perubahan 4.2.0). Situs belum pernah benar-benar online.

**Akar masalah:** `exceeded_serverless_functions_per_deployment` — folder `api/` berisi 17 Vercel Function, padahal plan **Hobby membatasi maksimal 12 function per deployment**.

## 2. Perbaikan: gateway terpadu `api/[[...path]].js`

- Enam endpoint kecil (`me`, `notifications`, `search`, `sitemap`, `analytics`, `db-wake`) digabung menjadi **SATU function catch-all**; handler lain (admin, content, upload, public-forms, portal, users, cases, osis, school, dapodik-sync) tetap sebagai function spesifik yang menang atas catch-all.
- Kode `triggerRestore` dipindah ke `api/_lib/db-wake.js` (folder berawalan `_` tidak dihitung sebagai function); `db-client.js` mengikuti.
- **Path lama tidak berubah sama sekali** — frontend tidak perlu penyesuaian.
- Total function kini **12** — tepat pada batas plan Hobby. Catatan: menambah function baru apa pun di `api/` akan membuat deployment gagal lagi; gabungkan ke gateway bila perlu.

## 3. Hasil verifikasi

- **Deployment pertama yang SUKSES**: commit `2acd3544` → state **READY**, production live.
- **Optimasi bundle**: chunk utama `index-*.js` **902 kB → 385 kB** (gzip 92 kB) lewat `manualChunks` di `vite.config.ts` — vendor-react 262 kB, vendor-supabase 223 kB, vendor 155 kB, vendor-lucide 27 kB. `tsc` + `vite build` ✓, unit test **17/17** ✓.
- **Verifikasi runtime** (log Vercel): gateway meneruskan request dengan benar (`/api/content` → handler content). Error yang tersisa hanya `PGRST205 — table not found`: **tabel database memang belum dibuat** (lihat Langkah Wajib).

## 4. Langkah wajib agar situs berfungsi penuh (urut, oleh pemilik)

1. **Jalankan SQL di Supabase → SQL Editor** (idempoten, aman diulang), urut: `sql/00_skema_inti.sql` → `01_skema.sql` → `02_data_dan_akses.sql` → `03_fitur_brand_peta.sql` → `04_akun_demo.sql`. Ini membuat 60+ tabel + RLS + seed peran/pengaturan/menu/kategori, kunci Brand/peta/sosial, dan menyambungkan akun demo. **Tanpa langkah ini seluruh halaman menampilkan pesan gagal muat.**
2. **Set env Vercel** `SUPABASE_SECRET_KEY` (Project → Settings → Environment Variables) — dibutuhkan function API saat runtime untuk akses melewati RLS. `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` bersifat opsional (frontend sudah punya fallback kunci publishable).
3. **Matikan SSO Deployment Protection** (Vercel → Settings → Deployment Protection → SSO Protection → Disabled). Saat ini AKTIF (`all_except_custom_domains`) sehingga pengunjung publik tidak bisa membuka situs tanpa login Vercel.
4. **Rotasi kredensial** yang pernah dikirim via chat: kunci rahasia Supabase (Dashboard → Settings → API) dan GitHub PAT (GitHub → Settings → Developer settings → Tokens).
5. **Unggah logo resmi** via Admin → Brand Sekolah → Logo & Identitas. Berkas `logo_smpn1_amlapura_putih.png` tidak tersedia di repo/upload sehingga tidak bisa dipasang otomatis; placeholder berlabel jelas tetap dipakai sesuai prinsip kejujuran konten.

## 5. Belum diuji (menunggu langkah di atas + perangkat nyata)

- Uji di HP nyata: peta/rute/ikon sosial/footer/skeleton (§8 prompt) — butuh browser ponsel sesudah SQL dijalankan dan SSO dimatikan.
- Alur login akun demo → dasbor admin → unggah logo → perubahan header/footer/loading.
- Unggahan gambar melalui jaringan lambat (kompresi klien + validasi server).

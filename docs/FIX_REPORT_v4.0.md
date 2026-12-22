# Laporan Perbaikan v4.0 — Data Dapodik & Kenyamanan Pengguna

Tanggal: 22 Desember 2026 · Basis: Prompt Induk v4.0/v4.1 (PDF diperbarui)
Ruang lingkup: data resmi Dapodik, halaman Data Sekolah, hero baru, menu cepat,
kontak/footer, aksesibilitas, sambutan login, tur admin, sinkronisasi Dapodik,
layar sukses SPMB.

## Ringkasan

Yang berubah: 12 berkas baru + 10 berkas diperbarui; 2 berkas SQL baru; skrip
jembatan + Edge Function; prompt induk diperbarui ke v4.1. Build produksi
(`tsc -b && vite build`) lolos, unit test 8/8 lolos.

## Tabel laporan (jujur — bagian, status, cara mengecek, kendala)

| # | Bagian | Status | Cara mengecek | Kendala |
|---|---|---|---|---|
| 1 | Data resmi Dapodik masuk sistem | **Selesai** | Buka `/data-sekolah` → tab Identitas/Sarana/Transparansi berisi data 21-12-2026; beranda menampilkan 948/43/14/29/A | Tabel `school_*` baru dibuat oleh `sql/01+02`; sebelum SQL dijalankan, tampil dari fallback konstanta (data sama) |
| 2 | Halaman publik "Data Sekolah" | **Selesai** | Menu cepat beranda → Data Sekolah; 4 tab + grafik batang + tabel + peta | Grafik dibuat tanpa pustaka chart (div/SVG) agar bundel tetap ringan |
| 3 | Hero baru (ilustrasi Bali, paralaks, kartu angka) | **Selesai** | Beranda: judul serif besar, candi bentar + Gunung Agung + teratai bergerak halus saat gulir; 4 kartu angka menumpang di bawah hero | Ilustrasi vektor, bukan foto (foto sekolah belum tersedia — sesuai aturan kejujuran) |
| 4 | 3 slide bawaan (Selamat Datang, SPMB, Fasilitas) | **Selesai** | Geser jari/di HP; titik di dalam hero | Slide dari DB tetap diutamakan bila admin mengisi hero_slides |
| 5 | Menu cepat tidak bertabrakan | **Selesai** | HP 320/360 px: label membungkus 2 baris; <360 px menjadi 3 kolom (kelas `.menu-cepat`) | — |
| 6 | Menu bawah tidak menutupi isi | **Selesai** | Gulir halaman paling bawah di HP: footer tidak tertutup | Padding digandakan (kelas + CSS dasar) |
| 7 | Kartu kontak + tombol Telepon/Email/Petunjuk Arah/WhatsApp | **Selesai** | Footer & bagian Lokasi beranda; tanpa URL mentah | Tombol WhatsApp hanya muncul bila admin mengisi `whatsapp` |
| 8 | Footer dikelompokkan + tanpa nomor versi + tahun dinamis | **Selesai** | Footer: Identitas/Jelajahi/Layanan/Kontak; tahun hak cipta 2026 dari sistem | — |
| 9 | Menu Aksesibilitas (A−/A/A+ + mode gelap) | **Selesai** | Ikon aksesibilitas di header & footer; pilihan tersimpan di perangkat | — |
| 10 | Sambutan setelah login (WITA) | **Selesai** | Login admin/guru → kartu "Selamat pagi/siang/sore/malam, [nama]" sekali per sesi | — |
| 11 | Salam + pintasan dasbor guru | **Selesai** | Portal guru: banner salam WITA + pintasan sesuai izin | — |
| 12 | Tur admin bisa dipraktikkan | **Selesai** | `/admin` → sorotan 4 panel berlubang; elemen bisa diketuk; Kembali/Lewati/Tutup/penanda langkah | Langkah "Daftar modul" & "Akun" sengaja infoOnly (hanya dijelaskan) |
| 13 | Admin → Data Sekolah (Profil/Siswa&PTK/Sarana/Indikator) | **Selesai** | Menu admin baru "Data Sekolah (Dapodik)" | Sarana & Indikator memakai CRUD generik; riwayat statistik di tab Siswa & PTK |
| 14 | Saklar Otomatis/Manual + status sinkron + peringatan 24 jam | **Selesai** | Tab Siswa & PTK → saklar + kartu Status Sinkron | Peringatan aktif sebelum kiriman pertama juga tampil |
| 15 | Jembatan Dapodik (sync_dapodik.py + endpoint + Edge Function) | **Selesai (kode)**; **Belum diuji di server Dapodik asli** | Ikuti `docs/DAPODIK_SYNC.md` | Nama kolom respons Dapodik asli perlu dicek saat uji coba pertama (skrip menolak mengirim bila beda — aman) |
| 16 | SQL skema + seed + RLS | **Selesai (berkas)**; belum dijalankan di Supabase produksi | Jalankan `sql/01_skema.sql` lalu `sql/02_data_dan_akses.sql` | Perlu akses SQL Editor Supabase milik sekolah |
| 17 | Layar sukses SPMB (nomor, langkah, cetak bukti) | **Selesai** | Kirim formulir SPMB → kartu hijau "Terima kasih…" + nomor + langkah + tombol cetak/lacak | — |
| 18 | Teks resmi tanpa kata "Contoh" di beranda (hero, mengapa memilih, fasilitas) | **Selesai** | Beranda: fallback teks resmi dipakai bila CMS kosong | Entri CMS lama yang bertanda Contoh masih bisa tampil bila admin tidak menonaktifkannya |
| 19 | Peta koordinat resmi + tombol Google Maps | **Selesai** | Beranda (bagian Lokasi) & `/data-sekolah` | Admin dapat menggeser pin via lat/lng |
| 20 | Build + unit test | **Lolos** | `npm run build` (tsc strict) & `npm run test:unit` 8/8 | Lint `no-explicit-any` adalah gaya lama proyek (tidak diubah agar tidak menyentuh ribuan baris) |

## Catatan kejujuran penting

1. **Belum bisa diuji di lingkungan nyata dari sini**: deploy Vercel, Supabase
   produksi, dan aplikasi Dapodik lokal ada di pihak sekolah. Semua yang
   bergantung pada keduanya ditandai di tabel di atas.
2. **Foto sekolah belum ada** — sesuai aturan, tidak ada foto internet yang
   dipakai; kartu memakai ilustrasi garis + ikon hingga admin mengunggah foto.
3. **Sambutan kepala sekolah tetap DRAF** sampai disetujui beliau.
4. **Tanggal SK Pendirian** di Dapodik keliru (1970-01-01) — sengaja tidak
   ditampilkan.

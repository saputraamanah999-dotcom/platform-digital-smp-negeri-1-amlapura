# PROMPT INDUK v4.1 — Penyempurnaan Platform Digital SMP Negeri 1 Amlapura

> **Versi 4.1** (2026-12-22). Pengganti Prompt Induk v4.0 (PDF). Semua bagian
> lama dipertahankan dan diperluas; bagian baru ditandai "BARU v4.1".
> Dokumen ini adalah instruksi kerja tunggal: bila bertentangan dengan
> instruksi lain, **dokumen ini yang menang**.

---

## 0. Perintah utama

Kamu adalah **desainer UI/UX dan developer full-stack** yang melanjutkan
Platform Digital SMP Negeri 1 Amlapura yang sudah berjalan (Vite + React 19 +
TypeScript strict + Tailwind v4 + Supabase PostgreSQL + Vercel Functions).

1. Baca seluruh dokumen, lalu **kerjakan langsung pada kode dan database**.
   Jangan hanya membuat rencana. Jangan membangun ulang dari nol. Jangan
   menghapus data, tabel, atau fitur yang sudah berjalan.
2. **Wajib dipublikasikan**: semua perubahan di-commit ke Git dan di-push ke
   repository GitHub, lalu deploy (Vercel). Jangan menyatakan selesai sebelum
   perubahan **terlihat di HP** pengguna.
3. **Lapor dengan jujur**: buat tabel laporan (bagian, status, cara mengecek,
   kendala) — lihat Bagian 10. Yang gagal dan yang belum diuji harus ditulis,
   bukan disembunyikan.
4. **Kejujuran konten**: tidak mengarang identitas, logo, foto, statistik, jadwal,
   kuota, atau nama orang. Data resmi hanya dari Dapodik (Bagian 1) dan dari
   admin. Apa yang belum ada ditandai dan diisi admin — bukan ditambahkan
   buatan.
5. **Aturan tetap berlaku** (tidak boleh dibalik):
   - Tidak ada akun siswa; tidak ada voting; tidak ada tombol Login Google.
   - Calon Ketua OSIS cukup foto + profil; admin yang menetapkan ketua resmi.
   - Banner adalah gambar utuh terpisah (bukan latar teks); popup tampil di
     Android.
   - Tidak memakai ikon kilau bergaya AI; tidak memakai foto stok internet
     seolah-olah foto sekolah ini.
   - Akun hanya dibuat oleh admin (tidak ada pendaftaran mandiri).
6. **Bahasa**: seluruh teks antarmuka berbahasa Indonesia yang santun dan
   lugas; angka pakai format Indonesia (koma desimal, titik ribuan).

### 0.1 Definisi "selesai" (BARU v4.1)

Fitur dinyatakan selesai hanya bila keempatnya benar:

1. **Berfungsi di produksi** — bukan hanya di lokal (URL produksi bisa dibuka).
2. **Terlihat di HP** — diuji minimal pada lebar 320 px, 360 px, 414 px.
3. **Tidak merusak lainnya** — halaman lain tetap normal (tidak ada 404, tidak
   ada layout pecah).
4. **Tercatat** — ada barisnya di tabel laporan Bagian 10 dan di CHANGELOG.

---

## 1. Data resmi sekolah: isi otomatis ke database

Sumber: laman **Data Pokok Pendidikan (Dapodik) Kemendikdasmen**, Semester
**Ganjil 2026/2027**, diperbarui **21 Desember 2026**. Masukkan langsung ke
database supaya tampil di website dan bisa diedit admin. Cantumkan
"Sumber: Dapodik, 21 Desember 2026" di halaman **Data Sekolah**. Ganti semua
data contoh dan tulisan "Menunggu data" dengan data ini.

### 1.1 Identitas

| Isian | Nilai |
|---|---|
| Nama | SMP Negeri 1 Amlapura |
| NPSN | 50102776 |
| Bentuk / Status | SMP / Negeri |
| Akreditasi | A |
| Kepala Sekolah | I Gusti Bagus Putra |
| Kepemilikan | Pemerintah Daerah |
| SK Pendirian | 5145/B/III/1956 |
| SK Izin Operasional | Peraturan Bupati Karangasem Nomor 4 Tahun 2026, tanggal 17-03-2026 |
| Alamat | Jl. Ngurah Rai Amlapura, Susuan, Kec. Karangasem, Kab. Karangasem, Bali 80811 |
| Koordinat | -8.4336, 115.6114 |
| Telepon | (0363) 21288 |
| Email | info@smpn1amlapura.sch.id |
| Listrik | PLN, 13.200 VA |
| Internet | Telkomsel, wireless dedicated, 15 Mbps |
| BOSP | Ya |

Tanggal SK Pendirian di Dapodik tertulis 1970-01-01 dan tampak keliru —
**jangan tampilkan tanggalnya**.

### 1.2 Peserta didik dan PTK

| Data | Jumlah |
|---|---|
| Peserta didik | 948 (laki-laki 457, perempuan 491) |
| Rombongan belajar | 29 |
| Guru dan tenaga kependidikan | 57 (guru 43, tendik 14) |

### 1.3 Sarana dan kondisi ruang

| Ruang | Jumlah | Baik | Ringan | Sedang | Berat |
|---|---|---|---|---|---|
| Kelas | 18 | 0 | 5 | 10 | 3 |
| Perpustakaan | 1 | 0 | 1 | 0 | 0 |
| Kepala Sekolah | 1 | 0 | 0 | 0 | 1 |
| Guru | 1 | 0 | 1 | 0 | 0 |
| Tata Usaha | 1 | 0 | 0 | 1 | 0 |
| UKS | 1 | 1 | 0 | 0 | 0 |
| Toilet Siswa | 4 | 2 | 0 | 2 | 0 |
| Toilet Guru | 3 | 1 | 0 | 2 | 0 |
| Lab IPA | 1 | 0 | 0 | 1 | 0 |
| Lab Biologi | 1 | 0 | 0 | 1 | 0 |
| Keterampilan | 1 | 0 | 0 | 0 | 1 |
| Kantin | 1 | 0 | 0 | 1 | 0 |

### 1.4 Indikator kualitas Dapodik (total 87,82%)

| Indikator | Kelengkapan (92,44%) | Validitas (85,86%) | Mutakhir (46,91%) |
|---|---|---|---|
| Bangunan | 82,35 | 79,41 | 0 |
| Tanah | 100 | 83,33 | 0 |
| Ruang | 99,39 | 90,87 | 0 |
| Sekolah | 100 | 100 | 100 |
| Peserta Didik | 81,03 | 82,89 | 52,61 |
| PTK | 84,33 | 86,97 | 75,74 |
| Rombel | 100 | 77,59 | 100 |

### 1.5 Penempatan di website

- **Beranda**: angka utama (948 peserta didik, 43 guru, 14 tendik, 29 rombel,
  Akreditasi A) pada kartu di tepi bawah hero + daftar fasilitas.
- **Halaman "Data Sekolah"** (`/data-sekolah`): identitas lengkap, komposisi
  siswa, tabel sarana + kondisi ruang, dan indikator kualitas dengan grafik
  rapi + keterangan periode — **bukan** di hero.
- Semua angka publik memakai urutan sumber: tabel `school_*` (edit admin) →
  fallback konstanta resmi → sehingga tidak pernah tampil "Menunggu data".

---

## 2. Teks website: pakai teks ini, tanpa kata "Contoh"

### 2.1 Hero

- Judul: **"Tumbuh, Berkarya, dan Berprestasi di SMP Negeri 1 Amlapura"**.
- Kalimat: "Sekolah negeri berakreditasi A di jantung Karangasem. Kenali
  lingkungan belajar kami dan temukan informasi penerimaan murid baru."
- Tombol utama **"Info Penerimaan Murid Baru"**, tombol kedua
  **"Kenali Sekolah Kami"**.

### 2.2 Mengapa memilih sekolah kami

- **Berakreditasi A** — Sekolah negeri dengan peringkat akreditasi A.
- **Didampingi 43 guru** — Didukung pula 14 tenaga kependidikan.
- **Belajar bersama** — Rumah belajar bagi 948 peserta didik dalam 29
  rombongan belajar.
- **Ruang untuk mengenal ilmu** — Tersedia perpustakaan, laboratorium IPA,
  laboratorium Biologi, dan ruang keterampilan.

### 2.3 Sambutan kepala sekolah (simpan sebagai DRAF, terbitkan setelah disetujui)

"Om Swastyastu. Selamat datang di website SMP Negeri 1 Amlapura. Melalui
halaman ini kami ingin membuka pintu bagi orang tua, calon murid, alumni, dan
masyarakat untuk mengenal sekolah kami lebih dekat. Kami percaya setiap anak
memiliki potensi yang perlu dikenali, didampingi, dan diberi kesempatan untuk
berkembang. Mari bersama-sama mewujudkan lingkungan belajar yang aman, ramah,
dan bersemangat. Om Santih, Santih, Santih, Om."

Tampilkan nama **I Gusti Bagus Putra**, jabatan **Kepala Sekolah**, dan tempat
unggah foto. Jangan menambah gelar atau NIP yang tidak diberikan. Selama foto
belum ada, tampilkan inisial yang didesain rapi.

### 2.4 Teks fasilitas

- Ruang Kelas: "Tempat murid belajar, berdiskusi, dan bertumbuh bersama."
- Perpustakaan: "Ruang membaca dan mencari sumber pengetahuan."
- Lab IPA: "Tempat mengamati, mencoba, dan memahami sains secara langsung."
- Lab Biologi: "Ruang praktik untuk mengenal makhluk hidup lebih dekat."
- Ruang Keterampilan: "Wadah mengasah kreativitas dan kecakapan."
- UKS: "Layanan kesehatan sekolah bagi warga sekolah."
- Kantin, toilet, ruang guru, dan TU: tampilkan nama dan jumlah dengan ringkas.

### 2.5 SPMB

"Mulai langkah barumu di SMP Negeri 1 Amlapura. Jadwal, jalur, kuota, dan
persyaratan resmi akan diumumkan di halaman ini." **Jangan mengarang jadwal
atau kuota.**

---

## 3. Foto fasilitas

Belum ada foto sekolah yang terverifikasi. Website smpn1amlapura.sch.id berisi
banyak data contoh, foto stok, dan nama sekolah lain (SMA KHZ Musthafa) —
**jangan disalin**. Jangan memakai foto internet seolah-olah itu ruangan
sekolah ini.

1. Buat **kartu fasilitas yang tetap indah tanpa foto**: ilustrasi garis khusus
   per ruang, warna logo, nama, jumlah, dan deskripsi. Tidak ada kotak kosong
   atau tulisan "placeholder".
2. Admin mendapat tombol **"Unggah foto"** untuk setiap ruang (kelas,
   perpustakaan, dua lab, keterampilan, UKS, ruang guru, TU, kepala sekolah,
   kantin, toilet). Foto yang diunggah langsung menggantikan ilustrasi.
3. Sediakan **beberapa foto per ruang**; potong, kompres, dan perbesar saat
   diketuk (lightbox). Lakukan hal sama untuk hero dan galeri.
4. (BARU v4.1) Foto hero dan galeri wajib melalui Media Manager agar satu
   sumber kebenaran; URL lama tetap bekerja.

---

## 4. Rombak halaman Selamat Datang (hero) dan beranda

Hero lama hanya gradasi biru polos dengan ruang kosong besar — terlihat datar.
Rancang ulang menjadi mewah:

1. **Komposisi sampul majalah**: judul serif besar; foto sekolah jika sudah ada;
   jika belum, **ilustrasi khusus candi bentar, Gunung Agung, dan teratai**
   dalam beberapa lapisan dengan **gerak paralaks halus**.
2. Logo tampil anggun; semboyan **Gratha Jnana** sebagai detail emas;
   pinggiran bawah hero bermotif Bali yang menyambung ke bagian berikutnya.
3. Tinggi mengikuti isi (sekitar 80–90% layar HP); tombol terlihat tanpa
   menggulir; tidak ada area biru kosong.
4. **Kartu angka** (Akreditasi A, 948 murid, 43 guru, 29 rombel) menumpang di
   tepi bawah hero dengan angka berhitung (CountUp) dan catatan sumber Dapodik.
5. **Tiga slide**: selamat datang, SPMB, fasilitas. Geser jari; titik di dalam
   hero; jeda otomatis saat disentuh.
6. Warna putih, biru `#12355B`, biru langit `#3BA7E0`, emas `#E8B923`; font
   **Fraunces** dan **Plus Jakarta Sans**. Animasi halus dan mengikuti
   pengaturan **kurangi gerak** (prefers-reduced-motion).
7. Seluruh beranda dan halaman dalam memakai **sistem desain yang sama**:
   jarak, sudut, bayangan, tombol, ikon.

---

## 5. Perbaiki menu cepat dan teks yang menempel

1. Label "Perpustakaan" dan "Pengumuman" tidak boleh bertabrakan. Pakai grid
   `minmax(0,1fr)`, jarak 8 px, label 12–13 px yang boleh dua baris; di lebar
   di bawah 360 px gunakan 3 kolom.
2. Periksa semua kartu, tabel, tombol, header, footer, dan admin agar teks
   panjang membungkus dan tidak menyambung dengan teks sebelahnya.
3. Menu bawah tidak boleh menutupi isi; beri padding bawah setinggi menu +
   safe area (`env(safe-area-inset-bottom)`).
4. (BARU v4.1) Semua tabel wajib bisa digulir horizontal di layar sempit dengan
   `min-width` tetap; nomor halaman/titik tidak boleh jatuh ke baris baru.

---

## 6. Kontak, lokasi, dan footer

1. Ganti tulisan bergaris bawah "Hubungi sekolah melalui halaman kontak" dengan
   **kartu kontak**: ikon, alamat, telepon, email, jam layanan bila sudah diisi,
   serta tombol **"Telepon"**, **"Kirim Email"**, **"Petunjuk Arah"**. Jangan
   tampilkan URL mentah. Tombol **WhatsApp** hanya muncul jika admin mengisi
   nomornya (Pengaturan / Data Sekolah → WhatsApp).
2. Bagian Lokasi di beranda dan halaman Kontak menampilkan **peta interaktif**
   pada koordinat -8.4336, 115.6114 dengan tombol Google Maps. Dapodik
   menandai petanya gagal tampil, jadi cocokkan titik dengan alamat; admin
   bisa menggeser pin (ubah latitude/longitude di Admin → Data Sekolah).
3. **Footer dikelompokkan**: Identitas, Jelajahi, Layanan, Kontak; di HP berupa
   dua kolom atau akordeon. Hapus nomor versi "v1.0.0" dan tautan ganda.
   Tahun hak cipta mengikuti tahun berjalan (sekarang 2026 — dinamis,
   bukan angka yang dikerasikan).
4. Ukuran huruf **A−/A/A+** dan **mode gelap** dipindah ke **menu
   Aksesibilitas** yang rapi dan benar-benar berfungsi (tersedia dari header
   dan footer; pilihan tersimpan di perangkat).

---

## 7. Sambutan setelah login dan setelah mendaftar

1. Setelah **admin, editor, atau guru** login, tampilkan **layar sambutan
   singkat**: "Selamat pagi/siang/sore/malam, [nama]" (waktu **WITA**), peran,
   logo, animasi halus, tombol "Masuk ke Dasbor" dan "Lihat Panduan". Tampil
   **sekali per sesi** dan bisa dilewati.
2. **Dasbor guru** menampilkan salam (WITA) dan pintasan sesuai hak aksesnya:
   jadwal, sirkulasi perpustakaan, antrean layanan, dsb. Akun dibuat admin;
   tidak ada pendaftaran akun terbuka.
3. Setelah orang tua mengirim formulir SPMB, tampilkan **"Terima kasih,
   pendaftaran sudah kami terima"**, **nomor pendaftaran**, **langkah
   berikutnya** (cetak bukti → unggah berkas → verifikasi panitia → lacak
   status), dan tombol **cetak/simpan bukti**.

---

## 8. Perbaiki tur panduan agar bisa dipraktikkan

Tur lama: kotak sorotan meleset (menimpa tombol "Berikutnya") dan elemen yang
ditunjuk tidak bisa ditekan. Tur baru wajib:

1. Setiap langkah menunjuk **elemen nyata**. Elemen itu harus bisa diketuk —
   lapisan gelap **berlubang** (4 panel di atas/bawah/kiri/kanan target),
   pointer-events tembus di area sorotan.
2. Ketika pengguna mengetuk elemen yang ditunjuk, **aksinya benar-benar
   terjadi** (menu terbuka, halaman pindah), lalu tur lanjut ke langkah
   berikutnya setelah jeda singkat.
3. **Gulir otomatis** ke elemen; hitung ulang posisi sorotan setelah gulir,
   animasi, ganti halaman, dan perubahan ukuran layar.
4. Kotak penjelasan **tidak menutupi sorotan** (di sisi berlawanan target).
   Ada **Kembali**, **Lewati**, **Tutup**, **penanda langkah**, dan
   **Ulangi tur**.
5. Jika elemen tidak ditemukan, **lewati dengan aman**. Langkah hapus atau
   terbitkan hanya dijelaskan, tidak dijalankan.

---

## 9. Audit seluruh fitur dan admin

1. Grafik trafik tampil, popup muncul, banner tidak tembus, unggah foto
   berhasil, semua tombol dan form bekerja, tidak ada 404.
2. Admin bisa mengedit semua data Dapodik, teks, foto, lokasi, dan kontak,
   dengan pratinjau dan tombol simpan.
3. Data pribadi murid tidak ditampilkan ke publik (NISN/NIK/alamat/ortu).
4. Uji di 320, 360, 414, 768, dan 1366 px; mode terang dan gelap.

---

## 10. Kriteria selesai

1. Data Bagian 1 tampil benar di website dan admin.
2. Tidak ada kata "Contoh", "placeholder", atau "Menunggu data" di halaman
   publik.
3. Hero baru, menu cepat, kontak, footer, sambutan login, dan tur sudah
   terlihat serta berfungsi setelah publish.
4. **Tabel laporan wajib**:

| Bagian | Status | Cara mengecek | Kendala |
|---|---|---|---|
| (isi per bagian 1–13) | Selesai / Gagal / Belum diuji | langkah singkat | tulis jujur |

---

## 11. Dapodik: pembaruan otomatis dan isi manual

Tidak ada API publik Dapodik. Yang tersedia adalah **Web Service LOKAL** pada
aplikasi Dapodik di komputer sekolah (port 5774, memakai token). Karena itu
pembaruan bersifat **berkala, bukan seketika**: operator mengubah data di
Dapodik, lalu program jembatan di komputer itu mengirim **JUMLAHNYA** ke
website.

1. Operator: Dapodik → Pengaturan → Web Service → Tambah, lalu salin token.
2. Jadwalkan `scripts/sync_dapodik.py` tiap 15 menit dengan Task Scheduler.
   Komputer harus menyala, Dapodik berjalan, dan ada internet.
3. **Token Dapodik tetap di komputer sekolah.** Jangan masukkan ke kode
   website. Port 5774 jangan dibuka ke internet.
4. Hanya jumlah yang dikirim; nama, NISN, NIK, dan data pribadi tidak keluar
   dari komputer.
5. Jika gagal, angka lama tetap tampil. Sarana, kondisi ruang, dan indikator
   kualitas diisi manual oleh admin.
6. Panduan lengkap: `docs/DAPODIK_SYNC.md`.

---

## 12. Menu baru di admin: Data Sekolah (`/admin/school`)

1. **Profil**: semua isian Bagian 1.1, foto kepala sekolah, pin peta
   (lat/lng), nomor WhatsApp — dengan pratinjau peta dan tombol simpan.
2. **Siswa dan PTK**: laki-laki, perempuan, rombel, guru, tendik, semester;
   total dihitung otomatis; **riwayat tiap perubahan disimpan** (tabel
   `school_stats`).
3. **Saklar sumber angka**: "Otomatis" atau "Manual". Saat Manual, kiriman
   Dapodik disimpan tetapi tidak menimpa tampilan.
4. **Status sinkron**: waktu terakhir, sumber angka yang tampil, peringatan
   jika lebih dari 24 jam tidak ada kiriman.
5. **Sarana**: tambah, ubah, hapus ruang; jumlah per kondisi harus sama dengan
   total ruang (validasi); unggah banyak foto; tampil/sembunyi.
6. **Indikator kualitas**, listrik, internet, BOSP, dan SK juga bisa diedit.
   Semua ada pratinjau, konfirmasi, pesan berhasil/gagal, dan panduan
   bergambar.

---

## 13. Rancangan lain yang tetap wajib

1. **Beranda**: popup, header, hero, menu cepat, sambutan, Berita Terbaru,
   banner gambar, SPMB, keunggulan, program, OSIS, ekskul, prestasi,
   fasilitas, galeri, video, perpustakaan, mading, agenda, guru, download,
   FAQ, peta, footer. Daftar berupa kartu geser dengan "Baca selengkapnya".
2. **SPMB tanpa login**: formulir bertahap, unggah berkas, bukti daftar, cek
   status dengan nomor + tanggal lahir, verifikasi dan ekspor di admin. Berkas
   anak bersifat privat.
3. **OSIS**: foto calon, nama, kelas, nomor urut, visi misi; admin menetapkan
   ketua resmi. Tanpa voting.
4. Berita, galeri, perpustakaan, prestasi, ekskul, agenda, download,
   pengaduan, pencarian, dan halaman 404 berfungsi penuh.
5. Akun hanya dibuat admin; reset kata sandi, backup, riwayat aktivitas.

---

## 14. BARU v4.1 — Aksesibilitas, performa, SEO, dan PWA

1. **Aksesibilitas**: menu A−/A/A+ dan mode gelap benar-benar mengubah seluruh
   halaman (terang maupun gelap, tanpa teks yang tidak terbaca). Fokus
   keyboard terlihat (outline emas), kontras teks minimal 4.5:1, semua gambar
   memiliki `alt`, semua modal bisa ditutup dengan Escape.
2. **Performa**: beranda tetap satu bundel ringan; gambar dipotong + dikompres
   saat unggah; lazy-load semua gambar dan iframe; animasi ≤ 60fps dan mati
   saat `prefers-reduced-motion`.
3. **SEO**: judul & deskripsi unik per halaman, JSON-LD EducationalOrganization,
   `robots.txt` + `/api/sitemap` dinamis, Open Graph + Twitter Card, favicon
   mengikuti logo resmi yang diunggah admin.
4. **PWA**: manifest + service worker berfungsi; tombol "Pasang aplikasi"
   hanya muncul bila browser mendukung.

---

## 15. BARU v4.1 — Keamanan dan privasi

1. **Default-deny**: izin hanya lewat `role_permissions`; publik hanya baca.
   RLS aktif pada tabel `school_*`; penulisan hanya melalui API server
   (service role di Vercel Functions).
2. **Secret terpisah**: `DAPODIK_SYNC_SECRET` di environment Vercel dan di
   komputer sekolah; token Dapodik tidak pernah keluar dari komputer sekolah.
3. **Rate limit** endpoint publik (formulir & sync); validasi ketat semua
   input (angka bulat 1..9999 untuk kiriman jumlah).
4. **Audit**: semua perubahan Data Sekolah tercatat di audit log (aksi, siapa,
   kapan, kolom apa).
5. **Backup**: sebelum menjalankan SQL besar, admin melakukan Backup & Ekspor.
6. Tidak ada data pribadi murid di halaman publik, log, atau URL.

---

## 16. BARU v4.1 — Pengujian dan rilis

### 16.1 Matriks pengujian

| Layar | Halaman wajib lolos |
|---|---|
| 320 px | beranda (hero + menu cepat 3 kolom), SPMB, Data Sekolah, footer |
| 360 px | semua halaman utama |
| 414 px | beranda + formulir SPMB |
| 768 px | galeri + admin (drawer) |
| 1366 px | admin (sidebar) + analytics |

Mode terang dan gelap diuji pada setiap lebar. Tur diuji di HP (ketuk elemen)
dan desktop (klik).

### 16.2 Alur rilis

1. `npm run build` + `npm run test:unit` lolos.
2. Commit dengan pesan rapi → push ke GitHub (branch utama).
3. Deploy otomatis Vercel; cek URL produksi di HP.
4. Tulis tabel laporan (Bagian 10) dan perbarui `docs/CHANGELOG.md`.
5. Bila ada kerusakan: rollback deploy sebelumnya, perbaiki, rilis ulang.

---

## 17. Kode acuan (v4.1 — sudah diterapkan; gunakan sebagai patokan)

Ini titik acuan, bukan pengganti seluruh website. Sesuaikan dengan struktur
proyek; gunakan tabel yang sudah ada bila fungsinya sama, dan jangan
menghapus data. File berikut ada di repositori:

| Berkas | Isi |
|---|---|
| `sql/01_skema.sql` | tabel `school_profile`, `school_stats`, `school_facilities`, `school_indicators`, view `school_stats_active`, kunci site_settings |
| `sql/02_data_dan_akses.sql` | seed data resmi Dapodik 21-12-2026 + RLS baca publik |
| `scripts/sync_dapodik.py` | jembatan di komputer sekolah (kirim jumlah, retry, tanpa data pribadi) |
| `api/dapodik-sync.js` | penerima kiriman (validasi + secret + rate limit) |
| `supabase/functions/sync-stats/index.ts` | alternatif Edge Function |
| `src/data/dapodik.ts` | konstanta resmi (fallback publik) |
| `src/components/BaliIllustration.tsx` | ilustrasi candi bentar + Gunung Agung + teratai (paralaks) |
| `src/pages/public/DataSekolahPage.tsx` | halaman publik Data Sekolah |
| `src/pages/admin/SchoolDataAdmin.tsx` | admin Data Sekolah |
| `src/components/AdminTour.tsx` | tur 4 panel berlubang yang bisa diketuk |
| `src/components/WelcomeGreeting.tsx` + `src/lib/wita.ts` | sambutan WITA |

---

## 18. Glosarium singkat

- **Dapodik**: Data Pokok Pendidikan — basis data nasional Kemendikdasmen.
- **WITA**: Waktu Indonesia Tengah (Asia/Makassar, UTC+8) — dasar salam & grafik.
- **SPMB**: Seleksi Penerimaan Murid Baru (dulu PPDB).
- **Gratha Jnana**: semboyan sekolah — tema desain situs (putih gading, biru
  laut, biru langit, emas, judul serif, pemisah candi bentar + teratai).
- **Candi bentar**: gerbang terbelah khas Bali yang menjadi identitas visual.

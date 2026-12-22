# Panduan Sinkronisasi Dapodik (v4.0)

Dapodik tidak menyediakan API publik. Yang tersedia adalah **Web Service LOKAL**
pada aplikasi Dapodik di komputer sekolah (port 5774, memakai token). Karena itu
pembaruan bersifat **berkala**, bukan seketika: operator mengubah data di Dapodik,
lalu program jembatan di komputer itu mengirim **jumlahnya** ke website.

## Yang aman & yang tidak

| Aturan | Keterangan |
|---|---|
| Token Dapodik tetap di komputer sekolah | Tidak pernah masuk kode website |
| Port 5774 tidak dibuka ke internet | Jembatan berjalan di komputer yang sama |
| Hanya jumlah yang dikirim | Nama, NISN, NIK, dan data pribadi tidak keluar |
| Jika gagal, angka lama tetap tampil | Website tidak pernah kosong |

## Langkah setup (sekali saja)

1. **SQL** — Jalankan `sql/01_skema.sql` lalu `sql/02_data_dan_akses.sql` di SQL
   Editor Supabase. Ini membuat tabel `school_*` dan mengisi data resmi awal.
2. **Secret** — Buat string acak panjang (mis. 32+ karakter). Set di dua tempat:
   - Vercel: Project → Settings → Environment Variables → `DAPODIK_SYNC_SECRET`.
   - Komputer sekolah: variabel `SYNC_SECRET` yang sama nilainya.
3. **Token Dapodik** — Di komputer sekolah: Dapodik → Pengaturan → Web Service →
   Tambah → salin token. Set sebagai `DAPODIK_TOKEN` (hanya di komputer itu).
4. **Uji manual** (komputer sekolah):
   ```bat
   set DAPODIK_TOKEN=... & set SYNC_URL=https://smpn1amlapura.vercel.app/api/dapodik-sync & set SYNC_SECRET=... & set SEMESTER=Ganjil 2026/2027 & python scripts\sync_dapodik.py
   ```
   Bila sukses, Admin → Data Sekolah → Status Sinkron menunjukkan waktu terakhir.
5. **Jadwalkan** tiap 15 menit dengan Task Scheduler (perintah ada di komentar
   atas `scripts/sync_dapodik.py`). Komputer harus menyala, Dapodik berjalan,
   dan ada internet.

## Saklar sumber angka

Admin → Data Sekolah → **Saklar Sumber Angka**:

- **Otomatis** — kiriman Dapodik langsung menimpa angka yang tampil (default).
- **Manual** — kiriman Dapodik tetap disimpan sebagai riwayat, tetapi yang tampil
  adalah angka yang diisi admin.

Sarana, kondisi ruang, dan indikator kualitas selalu diisi manual oleh admin
(dapat diedit kapan pun; SQL awal sudah mengisi data resmi 21 Desember 2026).

## Alternatif tanpa Vercel

`supabase/functions/sync-stats/index.ts` dapat di-deploy sebagai Edge Function
(`supabase functions deploy sync-stats --no-verify-jwt`) dengan secret
`SYNC_SECRET`; arahkan `SYNC_URL` jembatan ke URL function tersebut.

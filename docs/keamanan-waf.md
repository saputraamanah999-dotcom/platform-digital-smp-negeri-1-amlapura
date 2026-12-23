# Keamanan: WAF & Perlindungan Berlapis

Prinsip dari prompt: **WAF mengurangi risiko, tidak menjamin website kebal. Uji berkala.**
Dokumen ini menjelaskan apa yang sudah berjalan di aplikasi, apa yang harus dinyalakan di
tingkat hosting/DNS, dan cara mengujinya.

## 1. Yang sudah berjalan di tingkat aplikasi (kode, otomatis)

| Perlindungan | Lokasi | Keterangan |
|---|---|---|
| HTTPS | Vercel | Paksa HTTPS + `Strict-Transport-Security` 1 tahun |
| Header keamanan | `vercel.json` | CSP, `X-Content-Type-Options`, `X-Frame-Options: SAMEORIGIN`, `frame-ancestors 'self'`, COOP, Referrer-Policy, Permissions-Policy (kamera/mikrofon/geolocation/pembayaran dimatikan) |
| Hak akses di server | `api/_lib/auth.js`, `permissions.js` | Token Supabase diverifikasi di server; izin default-deny; RLS PostgreSQL |
| Query berparameter | Supabase PostgREST | Tidak ada query string mentah |
| Validasi input | semua `api/*.js` | `clean()`, whitelist tipe, batas panjang, `isSafeUrl`, `isSafeSocialUrl` |
| Sanitasi teks editor | `sanitizeHtml` | `<script>`, handler inline, `javascript:` dibuang |
| Rate limit | `_lib/http.js` | formulir publik 8/10 menit per IP; pelacakan 30/menit; unggah 6/10 menit (IP) dan 40/10 menit (petugas); login berada di Supabase Auth yang punya rate limit bawaan |
| Unggahan berkas | `api/upload.js` | gambar hanya JPG ≤ 5 MB, isi diperiksa (magic bytes), dibuat ulang sharp (EXIF/GPS dibuang), nama acak; SVG dilarang; dokumen ≤ 3 MB; folder dokumen hanya PDF dari petugas; lampiran SPMB privat via signed URL |
| Log | `audit_logs` + login | setiap mutasi tercatat; audit log dapat dilihat Admin → Audit Log |
| Backup | `scripts/`, Admin → Backup & Ekspor | ekspor rutin; restore terdokumentasi |
| Pembaruan paket | `package.json` | jalankan `npm outdated` + `npm audit fix` secara berkala |

## 2. WAF tingkat hosting/DNS (harus dinyalakan manual — jujur)

**Vercel (rencana saat ini) tidak menyediakan WAF yang dapat diatur sendiri.** Vercel punya
DDoS mitigation dan Web Application Firewall pada paket Enterprise, tetapi aturan per-situs
tidak tersedia di rencana gratis/hobby — jadi **tidak dibuat tombol WAF palsu di admin**.

Opsi yang benar-benar berfungsi:

1. **Cloudflare di depan domain sekolah (direkomendasikan, gratis)**
   - Pindahkan DNS domain sekolah ke Cloudflare, arahkan CNAME ke Vercel (`cname.vercel-dns.com`).
   - Aktifkan proxy (awan oranye) → managed rules, bot fight mode, rate limiting dasar aktif.
   - Aturan yang disarankan (Security → WAF):
     - Managed ruleset: aktif (SQLi, XSS umum).
     - **Rate limit** pada `/api/admin`, `/api/public-forms`, `/api/upload`: mis. 30 permintaan/menit per IP, blok 10 menit.
     - Challenge/tantangan anti-bot pada `/login` dan `/api/upload`.
     - Blokir negara/jalur yang tidak relevan bila sekolah hanya melayani Indonesia.
   - DNS di Cloudflare membuat domain tidak lagi "hijau" di Vercel Dashboard (normal), pastikan
     verifikasi domain di Vercel tetap berjalan.
2. **Vercel Firewall (jika naik paket Pro/Enterprise)** — aturan rate limit & IP block per proyek.
3. **Supabase** — pantau Auth rate limits (Settings → Auth) dan aktifkan CAPTCHA (hCaptcha/Turnstile)
   untuk login bila sering diserang.

Yang TIDAK dilakukan: menambah tombol/fitur "WAF" palsu di admin yang sebenarnya tidak
menyaring apa pun — hal ini eksplisit dilarang prompt dan menyesatkan operator.

## 3. Cara menguji berkala (per bulan)

1. `npm audit --production` dan perbarui dependensi.
2. Unggah `.php` yang diganti nama `.jpg` → harus **ditolak**; unggah JPG asli → **diterima**, unduh ulang → tidak ada EXIF/GPS (`exiftool` atau properti berkas).
3. Kirim 20 pengaduan berturut-turut → permintaan ke-9 harus **429**.
4. Coba akses `/api/admin` tanpa login → **401**; dengan akun tanpa izin → **403**.
5. Periksa header respons di `curl -I https://<domain>/` → CSP, HSTS, X-Frame-Options muncul.
6. Tinjau **Audit Log** admin dan **log Vercel** untuk pola mencurigakan.
7. Setelah Cloudflare aktif: uji rate limit WAF dengan `for i in {1..40}; do curl -s -o /dev/null -w "%{http_code}\n" https://<domain>/api/public-forms -X POST; done` → harus mulai 429/challenge.

## 4. Kerahasiaan kunci

- Kunci publishable (`sb_publishable_…`) **boleh** ada di browser.
- Kunci rahasia (`sb_secret_…`) **hanya** di Environment Variables Vercel — tidak pernah di repo, tidak pernah dikirim ke klien.
- Kunci/token yang pernah dibagikan lewat percakapan chat **sebaiknya dirotasi** (Supabase → Settings → API; GitHub → Developer settings → Personal access tokens).

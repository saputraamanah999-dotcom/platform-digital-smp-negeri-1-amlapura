#!/usr/bin/env python3
"""
sync_dapodik.py — Jembatan Dapodik → Website (komputer sekolah).

Dijalankan pada komputer sekolah yang dapat membuka aplikasi Dapodik lokal
(Web Service, default http://localhost:5774/WebService). HANYA JUMLAH yang
dikirim ke website — bukan data pribadi (nama, NISN, NIK tidak keluar).

Variabel lingkungan:
  DAPODIK_TOKEN  : token Web Service Dapodik (Dapodik > Pengaturan > Web Service)
  DAPODIK_URL    : opsional, default http://localhost:5774/WebService
  SYNC_URL       : https://<domain>/api/dapodik-sync
  SYNC_SECRET    : sama dengan DAPODIK_SYNC_SECRET di Vercel
  SEMESTER       : contoh "Ganjil 2026/2027"

Jadwalkan tiap 15 menit dengan Task Scheduler (Windows):
  schtasks /Create /TN "Sync Dapodik" /SC MINUTE /MO 15 /TR ^
    "python C:\\dapodik-bridge\\sync_dapodik.py"

Syarat berjalan: komputer menyala, aplikasi Dapodik aktif, ada internet.
Jika gagal, angka lama di website tetap tampil (aman).
"""

import json
import os
import sys
import time
import urllib.error
import urllib.request

NPSN = "50102776"
BASE = os.environ.get("DAPODIK_URL", "http://localhost:5774/WebService")
RETRY = 3
TIMEOUT = 60


def gagal(pesan):
    print("GAGAL:", pesan)
    sys.exit(1)


def ambil(nama):
    """Ambil seluruh baris dari Web Service Dapodik (validasi pagination)."""
    req = urllib.request.Request(
        f"{BASE}/{nama}?npsn={NPSN}",
        headers={"Authorization": "Bearer " + os.environ["DAPODIK_TOKEN"]},
    )
    with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
        data = json.load(r)
    rows = data.get("rows")
    if not isinstance(rows, list) or not rows:
        gagal(f"{nama}: data kosong/tidak dikenali, batal kirim")
    total = data.get("results")
    if isinstance(total, int) and total > len(rows):
        gagal(f"{nama}: hanya {len(rows)} dari {total} baris, batal kirim")
    return rows


def hitung():
    siswa = ambil("getPesertaDidik")
    gtk = ambil("getGtk")
    rombel = ambil("getRombonganBelajar")

    l = sum(1 for s in siswa if s.get("jenis_kelamin") == "L")
    p = sum(1 for s in siswa if s.get("jenis_kelamin") == "P")
    guru = sum(1 for g in gtk if "guru" in str(g.get("jenis_ptk_id_str", "")).lower())
    kelas = sum(1 for r in rombel if str(r.get("jenis_rombel_str", "")).lower() == "kelas")

    if l + p != len(siswa) or not (guru and kelas):
        gagal("Nama kolom berbeda dengan respons asli Dapodik — cek dan sesuaikan")

    return {
        "semester": os.environ["SEMESTER"],
        "siswa_l": l,
        "siswa_p": p,
        "rombel": kelas,
        "guru": guru,
        "tendik": len(gtk) - guru,
    }


def kirim(isi):
    req = urllib.request.Request(
        os.environ["SYNC_URL"],
        data=json.dumps(isi).encode(),
        method="POST",
        headers={
            "Content-Type": "application/json",
            "x-sync-secret": os.environ["SYNC_SECRET"],
        },
    )
    with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
        print("TERKIRIM:", r.status, isi)


def main():
    for var in ("DAPODIK_TOKEN", "SYNC_URL", "SYNC_SECRET", "SEMESTER"):
        if not os.environ.get(var):
            gagal(f"Variabel lingkungan {var} belum diisi")

    terakhir = None
    for percobaan in range(1, RETRY + 1):
        try:
            isi = hitung()
            kirim(isi)
            return
        except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
            terakhir = e
            print(f"Percobaan {percobaan}/{RETRY} gagal: {e}")
            time.sleep(10 * percobaan)
    gagal(f"Semua percobaan gagal: {terakhir}")


if __name__ == "__main__":
    main()

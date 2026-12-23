// realtime.js — klien Supabase khusus Realtime (broadcast server → browser).
// Memakai klien utama: Realtime hanya butuh koneksi websocket, tabel tetap
// default-deny (RLS) sehingga tidak ada akses baca langsung.
import supabase from '../db-client.js';

export const realtimeClient = supabase;

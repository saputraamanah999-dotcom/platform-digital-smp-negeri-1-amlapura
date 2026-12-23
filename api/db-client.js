// Klien Supabase sisi server (Vercel Functions) memakai kunci rahasia.
// Nama variabel didukung: SUPABASE_SECRET_KEY (kunci baru sb_secret_…)
// dan SUPABASE_SERVICE_ROLE_KEY (nama lama) sebagai cadangan.
import { createClient } from '@supabase/supabase-js';
import { triggerRestore } from './_lib/db-wake.js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const secret =
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_PUBLISHABLE_KEY || // publishable hanya untuk fallback baca publik
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !secret) {
  console.error('Konfigurasi Supabase tidak lengkap: set NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SECRET_KEY di Environment Variables Vercel.');
}

const supabase = createClient(url || '', secret || '', {
  global: {
    fetch: async (url, options) => {
      const res = await fetch(url, options);
      if (!res.ok && res.status >= 500) triggerRestore();
      return res;
    },
  },
});

export default supabase;

// Supabase Edge Function — alternatif penerima kiriman Dapodik bila sekolah
// memilih Supabase (bukan Vercel Function /api/dapodik-sync.js).
//
// Deploy:  supabase functions deploy sync-stats --no-verify-jwt
// Secrets: supabase secrets set SYNC_SECRET=...   (acak & panjang)
// Jembatan di komputer sekolah memakai SYNC_URL = https://<ref>.supabase.co/functions/v1/sync-stats
// Token Dapodik tetap di komputer sekolah — tidak pernah masuk kode website.
import { createClient } from "npm:@supabase/supabase-js@2";

const KOLOM = ["siswa_l", "siswa_p", "rombel", "guru", "tendik"];

const sah = (v: unknown): v is number =>
  Number.isInteger(v) && (v as number) > 0 && (v as number) < 10000;

Deno.serve(async (req) => {
  const secret = Deno.env.get("SYNC_SECRET");
  if (req.method !== "POST" || !secret || req.headers.get("x-sync-secret") !== secret) {
    return new Response("Ditolak", { status: 401 });
  }
  const b = await req.json().catch(() => null);
  const valid =
    b && typeof b.semester === "string" && b.semester.length <= 80 &&
    KOLOM.every((k) => sah(b[k]));
  if (!valid) return new Response("Data tidak sah", { status: 400 });

  const db = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const baris = Object.fromEntries(KOLOM.map((k) => [k, b[k]]));
  const { error } = await db
    .from("school_stats")
    .insert({ ...baris, semester: b.semester, sumber: "dapodik" });
  if (error) {
    console.error("insert school_stats gagal:", error.message);
    return new Response("Gagal menyimpan", { status: 500 });
  }

  await db
    .from("site_settings")
    .upsert({ key: "school_sync_last", value: new Date().toISOString() }, { onConflict: "key" });

  return Response.json({ ok: true });
});

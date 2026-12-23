// broadcast.js — Sinyal realtime "resource X berubah" (Prompt Induk §5).
// Server mengirim broadcast ke channel 'site-updates' setelah admin menyimpan;
// klien yang berlangganan memuat ulang lewat API. Bila realtime gagal,
// polling cadangan tetap berjalan sehingga data tidak pernah macet.
import { realtimeClient } from './realtime.js';

const QUIET = (p) => Promise.race([
  p,
  new Promise((resolve) => setTimeout(() => resolve(false), 2000)),
]);

export function broadcastChange(resource, id) {
  if (!realtimeClient || !resource) return;
  QUIET((async () => {
    const ch = realtimeClient.channel('site-updates', { config: { broadcast: { self: false } } });
    await new Promise((resolve) => ch.subscribe((status) => resolve(status === 'SUBSCRIBED')));
    await ch.send({ type: 'broadcast', event: 'resource', payload: { resource, id: id ?? null } });
    await new Promise((r) => setTimeout(r, 80));
    await realtimeClient.removeChannel(ch);
    return true;
  })()).catch(() => { /* realtime bonus; polling tetap jalan */ });
}

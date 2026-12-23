/**
 * device.ts — identitas perangkat untuk batas "satu ulasan / satu suara per HP".
 * UUID acak disimpan di localStorage (bukan data pribadi) lalu di-hash di server.
 * Juga dipakai untuk reaksi mading (toggle per perangkat).
 */
const KEY = 'smpn1_device_id';

export function getDeviceId(): string {
  try {
    let id = localStorage.getItem(KEY);
    if (!id) {
      id = typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `d-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
      localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return 'd-anon';
  }
}

export const deviceParams = (): Record<string, string> => ({ device_hash: getDeviceId() });

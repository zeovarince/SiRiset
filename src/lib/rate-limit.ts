/**
 * Pembatas laju (in-memory sliding window) untuk percobaan login gagal.
 * Mencegah brute-force kredensial NIM/NIP pada satu instance server.
 */
const WINDOW_MS = 15 * 60 * 1000; // 15 menit
const MAX_FAILURES = 10;
const MAX_KEYS = 2000;

const globalForRateLimit = globalThis as unknown as {
  sirisetLoginRateLimit?: Map<string, number[]>;
};

const buckets = (globalForRateLimit.sirisetLoginRateLimit ??= new Map<string, number[]>());

function prune(now: number) {
  for (const [key, timestamps] of buckets) {
    const active = timestamps.filter((t) => now - t < WINDOW_MS);
    if (active.length === 0) buckets.delete(key);
    else buckets.set(key, active);
  }
}

export function checkLoginRateLimit(key: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const timestamps = (buckets.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (timestamps.length === 0) {
    buckets.delete(key);
    return { allowed: true, retryAfterSec: 0 };
  }
  buckets.set(key, timestamps);
  if (timestamps.length >= MAX_FAILURES) {
    const oldest = timestamps[0];
    const retryAfterSec = Math.max(1, Math.ceil((WINDOW_MS - (now - oldest)) / 1000));
    return { allowed: false, retryAfterSec };
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function recordLoginFailure(key: string) {
  const now = Date.now();
  if (buckets.size >= MAX_KEYS) prune(now);
  const timestamps = (buckets.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  timestamps.push(now);
  buckets.set(key, timestamps);
}

export function clearLoginFailures(key: string) {
  buckets.delete(key);
}

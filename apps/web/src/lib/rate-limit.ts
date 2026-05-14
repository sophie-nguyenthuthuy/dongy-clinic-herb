/**
 * Token-bucket rate limiter, in-process. Production should swap this for
 * Redis or pg-boss-backed counters — see ops/k8s/notes.md for the path.
 */

interface Bucket {
  tokens: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  resetAt: number;
}

export function consume(key: string, limitPerMinute: number): RateLimitResult {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    const fresh: Bucket = { tokens: limitPerMinute - 1, resetAt: now + 60_000 };
    buckets.set(key, fresh);
    return { ok: true, remaining: fresh.tokens, resetAt: fresh.resetAt };
  }
  if (bucket.tokens <= 0) {
    return { ok: false, remaining: 0, resetAt: bucket.resetAt };
  }
  bucket.tokens -= 1;
  return { ok: true, remaining: bucket.tokens, resetAt: bucket.resetAt };
}


if (typeof setInterval === 'function') {
  setInterval(
    () => {
      const now = Date.now();
      for (const [k, v] of buckets) {
        if (v.resetAt <= now) buckets.delete(k);
      }
    },
    5 * 60_000,
  ).unref?.();
}

/** Best-effort in-memory fixed-window limiter. Per server instance only (documented limitation on serverless). */
export function createRateLimiter(limit: number, windowMs: number, now: () => number = Date.now) {
  const hits = new Map<string, { count: number; resetAt: number }>();
  return function check(key: string): boolean {
    const t = now();
    if (hits.size > 5_000) for (const [k, v] of hits) if (v.resetAt <= t) hits.delete(k);
    const h = hits.get(key);
    if (!h || h.resetAt <= t) {
      hits.set(key, { count: 1, resetAt: t + windowMs });
      return true;
    }
    h.count++;
    return h.count <= limit;
  };
}

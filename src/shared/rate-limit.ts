import { createHash } from 'node:crypto';

export function createRateLimiter(maxRequests: number, windowMs: number) {
  const requestsByUser = new Map<string, number[]>();

  return function isRateLimited(authorization: string): boolean {
    const key = createHash('sha256').update(authorization).digest('hex');
    const now = Date.now();
    const recent = (requestsByUser.get(key) ?? []).filter((time) => now - time < windowMs);

    if (recent.length >= maxRequests) {
      requestsByUser.set(key, recent);
      return true;
    }

    recent.push(now);
    requestsByUser.set(key, recent);
    return false;
  };
}

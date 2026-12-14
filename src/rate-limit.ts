import { createHash } from 'node:crypto';

const MAX_SEARCHES = 5;
const WINDOW_MS = 60_000;

const searchesByUser = new Map<string, number[]>();

function userKey(authorization: string): string {
  return createHash('sha256').update(authorization).digest('hex');
}

export function isRateLimited(authorization: string): boolean {
  const key = userKey(authorization);
  const now = Date.now();
  const recent = (searchesByUser.get(key) ?? []).filter((time) => now - time < WINDOW_MS);

  if (recent.length >= MAX_SEARCHES) {
    searchesByUser.set(key, recent);
    return true;
  }

  recent.push(now);
  searchesByUser.set(key, recent);
  return false;
}

import type { PublicProgramConfig } from '../shared/types';

const CONFIG_CACHE_KEY = 'config:public';
const EPOCH_KEY = 'session:epoch';

export async function getCachedPublicConfig(kv: KVNamespace): Promise<PublicProgramConfig | null> {
  try {
    return await kv.get<PublicProgramConfig>(CONFIG_CACHE_KEY, 'json');
  } catch {
    return null;
  }
}

export async function setCachedPublicConfig(
  kv: KVNamespace,
  config: PublicProgramConfig
): Promise<void> {
  await kv.put(CONFIG_CACHE_KEY, JSON.stringify(config), { expirationTtl: 300 });
}

export async function invalidatePublicConfig(kv: KVNamespace): Promise<void> {
  await kv.delete(CONFIG_CACHE_KEY);
}

export interface RateLimitResult {
  allowed: boolean;
  count: number;
  retryAfterSec: number;
}

export async function checkAndIncrementRateLimit(
  kv: KVNamespace,
  bucketKey: string,
  limit: number,
  windowSec: number
): Promise<RateLimitResult> {
  const nowSec = Math.floor(Date.now() / 1000);
  const windowId = Math.floor(nowSec / windowSec);
  const key = `rl:${bucketKey}:${windowId}`;
  const currentRaw = await kv.get(key);
  const current = currentRaw ? Number.parseInt(currentRaw, 10) || 0 : 0;
  const retryAfterSec = Math.max(1, (windowId + 1) * windowSec - nowSec);

  if (current >= limit) {
    return { allowed: false, count: current, retryAfterSec };
  }

  const next = current + 1;
  await kv.put(key, String(next), { expirationTtl: Math.max(60, windowSec + 10) });
  return { allowed: true, count: next, retryAfterSec };
}

export async function getSessionEpoch(kv: KVNamespace): Promise<number> {
  const raw = await kv.get(EPOCH_KEY);
  return raw ? Number.parseInt(raw, 10) || 1 : 1;
}

export async function bumpSessionEpoch(kv: KVNamespace): Promise<number> {
  const next = (await getSessionEpoch(kv)) + 1;
  await kv.put(EPOCH_KEY, String(next));
  return next;
}

export async function isJtiRevoked(kv: KVNamespace, jti: string): Promise<boolean> {
  const found = await kv.get(`revoked:jti:${jti}`);
  return found !== null;
}

export async function revokeJti(kv: KVNamespace, jti: string, ttlSec = 43200): Promise<void> {
  await kv.put(`revoked:jti:${jti}`, '1', { expirationTtl: Math.max(60, ttlSec) });
}

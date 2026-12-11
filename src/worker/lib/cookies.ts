import type { Context } from 'hono';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import { hmacSha256Hex, normalizeIpBucket } from '../../domain/security.rules';
import { isHttpsOrigin, type WorkerEnv } from '../../infra/env';
import { getProgramSettings } from '../../infra/d1.settings.repo';
import { getCachedPublicConfig, setCachedPublicConfig } from '../../infra/kv.store';
import type { PublicProgramConfig } from '../../shared/types';

export function adminCookieName(env: WorkerEnv): string {
  return isHttpsOrigin(env) ? '__Host-churros-admin' : 'churros-admin';
}

export function memberCookieName(env: WorkerEnv): string {
  return isHttpsOrigin(env) ? '__Host-churros-member' : 'churros-member';
}

export function setAuthCookie<E extends { Bindings: WorkerEnv }>(
  c: Context<E>,
  name: string,
  value: string,
  maxAgeSec: number,
  sameSite: 'Strict' | 'Lax'
): void {
  setCookie(c, name, value, {
    httpOnly: true,
    secure: isHttpsOrigin(c.env),
    sameSite,
    path: '/',
    maxAge: maxAgeSec
  });
}

export function clearAuthCookie<E extends { Bindings: WorkerEnv }>(
  c: Context<E>,
  name: string
): void {
  deleteCookie(c, name, {
    path: '/',
    secure: isHttpsOrigin(c.env)
  });
}

export function readAuthCookie<E extends { Bindings: WorkerEnv }>(
  c: Context<E>,
  name: string
): string | undefined {
  return getCookie(c, name);
}

export function getClientIpBucket<E extends { Bindings: WorkerEnv }>(c: Context<E>): string {
  const cfIp = c.req.header('cf-connecting-ip');
  return normalizeIpBucket(cfIp || '127.0.0.1');
}

export async function getIpHash<E extends { Bindings: WorkerEnv }>(c: Context<E>): Promise<string> {
  return hmacSha256Hex(c.env.IP_HMAC_SECRET, getClientIpBucket(c));
}

export function isAllowedMutationOrigin<E extends { Bindings: WorkerEnv }>(c: Context<E>): boolean {
  let allowedOrigin = '';
  try {
    allowedOrigin = new URL(c.env.APP_PUBLIC_URL).origin;
  } catch {
    return false;
  }
  const reqOrigin = c.req.header('origin');
  const secFetchSite = c.req.header('sec-fetch-site');
  if (reqOrigin && reqOrigin !== allowedOrigin) return false;
  if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'none') return false;
  return true;
}

export async function loadLivePublicConfig(env: WorkerEnv): Promise<PublicProgramConfig> {
  const cached = await getCachedPublicConfig(env.LOYALTY_KV);
  if (cached) return cached;
  const fresh = await getProgramSettings(env.DB, env.APP_PUBLIC_URL);
  await setCachedPublicConfig(env.LOYALTY_KV, fresh);
  return fresh;
}

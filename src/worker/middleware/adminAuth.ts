import type { MiddlewareHandler } from 'hono';
import {
  constantTimeEqual,
  hmacSha256Bytes,
  hmacSha256Hex,
  verifySessionToken,
  type SessionClaims
} from '../../domain/security.rules';
import { assertRuntimeSecrets, type WorkerEnv } from '../../infra/env';
import { getSessionEpoch, isJtiRevoked } from '../../infra/kv.store';
import { adminCookieName, isAllowedMutationOrigin, readAuthCookie } from '../lib/cookies';

export interface AdminVariables {
  adminSession: SessionClaims;
  csrfToken: string;
}

const MUTATION_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export const requireAdminAuth: MiddlewareHandler<{
  Bindings: WorkerEnv;
  Variables: AdminVariables;
}> = async (c, next) => {
  assertRuntimeSecrets(c.env);
  const rawToken = readAuthCookie(c, adminCookieName(c.env));
  if (!rawToken) {
    return c.json({ error: 'Autenticação administrativa necessária.' }, 401);
  }

  const claims = await verifySessionToken(rawToken, c.env.SESSION_SECRET, 'admin');
  if (!claims) {
    return c.json({ error: 'Sessão inválida ou expirada.' }, 401);
  }

  const [currentEpoch, revoked] = await Promise.all([
    getSessionEpoch(c.env.LOYALTY_KV),
    isJtiRevoked(c.env.LOYALTY_KV, claims.jti)
  ]);

  if (revoked || claims.epoch < currentEpoch) {
    return c.json({ error: 'Sessão revogada. Faça login novamente.' }, 401);
  }

  if (MUTATION_METHODS.has(c.req.method)) {
    if (!isAllowedMutationOrigin(c)) {
      return c.json({ error: 'Origem ou requisição cross-site não autorizada.' }, 403);
    }

    const headerCsrf = c.req.header('x-csrf-token') || '';
    const expectedBytes = await hmacSha256Bytes(c.env.CSRF_SECRET, claims.jti);
    const receivedBytes = hexToBytes(headerCsrf);
    if (!receivedBytes || !constantTimeEqual(expectedBytes, receivedBytes)) {
      return c.json({ error: 'Token CSRF inválido ou ausente.' }, 403);
    }
  }

  const csrfToken = await hmacSha256Hex(c.env.CSRF_SECRET, claims.jti);
  c.set('adminSession', claims);
  c.set('csrfToken', csrfToken);
  await next();
  return;
};

function hexToBytes(hex: string): Uint8Array | null {
  if (!/^[0-9a-f]{64}$/i.test(hex)) return null;
  const out = new Uint8Array(32);
  for (let i = 0; i < 32; i += 1) {
    out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

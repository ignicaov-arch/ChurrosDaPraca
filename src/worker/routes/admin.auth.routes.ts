import { Hono } from 'hono';
import {
  hmacSha256Hex,
  signSessionToken,
  verifyAdminTokenConstantTime
} from '../../domain/security.rules';
import { appendAuditLog } from '../../infra/d1.audit.repo';
import { assertRuntimeSecrets, type WorkerEnv } from '../../infra/env';
import {
  bumpSessionEpoch,
  checkAndIncrementRateLimit,
  getSessionEpoch,
  revokeJti
} from '../../infra/kv.store';
import { AdminLoginSchema } from '../../shared/schemas';
import {
  adminCookieName,
  clearAuthCookie,
  getClientIpBucket,
  getIpHash,
  setAuthCookie
} from '../lib/cookies';
import { requireAdminAuth, type AdminVariables } from '../middleware/adminAuth';

const adminAuthRoutes = new Hono<{ Bindings: WorkerEnv; Variables: AdminVariables }>();

adminAuthRoutes.post('/login', async (c) => {
  assertRuntimeSecrets(c.env);
  const ipBucket = getClientIpBucket(c);
  const ipHash = await getIpHash(c);

  const [ipRl, globalRl] = await Promise.all([
    checkAndIncrementRateLimit(c.env.LOYALTY_KV, `adm-login-ip:${ipBucket}`, 5, 900),
    checkAndIncrementRateLimit(c.env.LOYALTY_KV, 'adm-login-global', 25, 900)
  ]);

  if (!ipRl.allowed || !globalRl.allowed) {
    const retryAfter = Math.max(ipRl.retryAfterSec, globalRl.retryAfterSec);
    c.header('Retry-After', String(retryAfter));
    await appendAuditLog(c.env.DB, {
      action: 'ADMIN_LOGIN_RATE_LIMITED',
      actor: 'anonymous',
      ipHash
    });
    return c.json({ error: 'Muitas tentativas. Acesso temporariamente bloqueado.' }, 429);
  }

  const parsed = AdminLoginSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: 'Credenciais inválidas.' }, 400);
  }

  const ok = await verifyAdminTokenConstantTime(
    parsed.data.token,
    c.env.ADMIN_ACCESS_TOKEN,
    c.env.SESSION_SECRET
  );

  if (!ok) {
    await appendAuditLog(c.env.DB, {
      action: 'ADMIN_LOGIN_FAILED',
      actor: 'anonymous',
      ipHash
    });
    return c.json({ error: 'Credenciais inválidas.' }, 401);
  }

  const jti = crypto.randomUUID();
  const epoch = await getSessionEpoch(c.env.LOYALTY_KV);
  const sessionJwt = await signSessionToken(
    { sub: 'super-admin', role: 'admin', jti, epoch },
    c.env.SESSION_SECRET,
    43200
  );
  const csrfToken = await hmacSha256Hex(c.env.CSRF_SECRET, jti);

  setAuthCookie(c, adminCookieName(c.env), sessionJwt, 43200, 'Strict');
  await appendAuditLog(c.env.DB, {
    action: 'ADMIN_LOGIN_SUCCESS',
    actor: 'super-admin',
    ipHash
  });

  return c.json({ authenticated: true, csrfToken });
});

adminAuthRoutes.get('/me', requireAdminAuth, (c) => {
  return c.json({
    authenticated: true,
    csrfToken: c.get('csrfToken')
  });
});

adminAuthRoutes.post('/logout', requireAdminAuth, async (c) => {
  const session = c.get('adminSession');
  await revokeJti(c.env.LOYALTY_KV, session.jti);
  clearAuthCookie(c, adminCookieName(c.env));
  await appendAuditLog(c.env.DB, {
    action: 'ADMIN_LOGOUT',
    actor: 'super-admin',
    ipHash: await getIpHash(c)
  });
  return c.json({ ok: true });
});

adminAuthRoutes.post('/sessions/revoke-all', requireAdminAuth, async (c) => {
  const nextEpoch = await bumpSessionEpoch(c.env.LOYALTY_KV);
  clearAuthCookie(c, adminCookieName(c.env));
  await appendAuditLog(c.env.DB, {
    action: 'ADMIN_SESSIONS_REVOKED_ALL',
    actor: 'super-admin',
    ipHash: await getIpHash(c),
    metadata: { nextEpoch }
  });
  return c.json({ revoked: true, epoch: nextEpoch });
});

export { adminAuthRoutes };

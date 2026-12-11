import { Hono } from 'hono';
import { verifySessionToken, type SessionClaims } from '../../domain/security.rules';
import { appendAuditLog } from '../../infra/d1.audit.repo';
import { findCustomerById } from '../../infra/d1.customers.repo';
import { anonymizeCustomerAccount, getCustomerHistory } from '../../infra/d1.ledger.repo';
import { assertRuntimeSecrets, type WorkerEnv } from '../../infra/env';
import { isJtiRevoked, revokeJti } from '../../infra/kv.store';
import { buildCustomerCardDto } from '../lib/cardMapper';
import {
  clearAuthCookie,
  getIpHash,
  isAllowedMutationOrigin,
  memberCookieName,
  readAuthCookie
} from '../lib/cookies';

const memberRoutes = new Hono<{ Bindings: WorkerEnv }>();

async function authenticateMember(
  c: import('hono').Context<{ Bindings: WorkerEnv }>
): Promise<{ claims: SessionClaims } | { res: Response }> {
  assertRuntimeSecrets(c.env);
  const token = readAuthCookie(c, memberCookieName(c.env));
  if (!token) return { res: c.json({ error: 'Não autenticado.' }, 401) };
  const claims = await verifySessionToken(token, c.env.SESSION_SECRET, 'member');
  if (!claims || (await isJtiRevoked(c.env.LOYALTY_KV, claims.jti))) {
    return { res: c.json({ error: 'Sessão expirada ou revogada.' }, 401) };
  }
  return { claims };
}

memberRoutes.get('/customers/me', async (c) => {
  const auth = await authenticateMember(c);
  if ('res' in auth) return auth.res;
  const customer = await findCustomerById(c.env.DB, auth.claims.sub);
  if (!customer || customer.status !== 'active') return c.json({ error: 'Não encontrado.' }, 404);
  return c.json(await buildCustomerCardDto(c.env, customer, true));
});

memberRoutes.post('/customers/me/logout', async (c) => {
  if (!isAllowedMutationOrigin(c)) {
    return c.json({ error: 'Origem não autorizada.' }, 403);
  }
  const token = readAuthCookie(c, memberCookieName(c.env));
  if (token) {
    const claims = await verifySessionToken(token, c.env.SESSION_SECRET, 'member').catch(() => null);
    if (claims) {
      const ttl = Math.max(60, claims.exp - Math.floor(Date.now() / 1000));
      await revokeJti(c.env.LOYALTY_KV, claims.jti, ttl);
    }
  }
  clearAuthCookie(c, memberCookieName(c.env));
  return c.json({ ok: true });
});

memberRoutes.get('/customers/me/export', async (c) => {
  const auth = await authenticateMember(c);
  if ('res' in auth) return auth.res;
  const customer = await findCustomerById(c.env.DB, auth.claims.sub);
  if (!customer || customer.status !== 'active') return c.json({ error: 'Não encontrado.' }, 404);

  const history = await getCustomerHistory(c.env.DB, customer.id, 100);
  return c.json({
    exportedAt: new Date().toISOString(),
    holder: {
      loyaltyCode: customer.loyalty_code,
      name: customer.name,
      phone: customer.phone_e164,
      birthDayMonth: customer.birth_day_month,
      pointsBalance: customer.points_balance,
      lifetimePoints: customer.lifetime_points,
      totalRedemptions: customer.total_redemptions,
      createdAt: customer.created_at
    },
    ledger: history.ledger,
    redemptions: history.redemptions
  });
});

memberRoutes.delete('/customers/me', async (c) => {
  if (!isAllowedMutationOrigin(c)) {
    return c.json({ error: 'Origem não autorizada.' }, 403);
  }
  const auth = await authenticateMember(c);
  if ('res' in auth) return auth.res;
  const { claims } = auth;

  const ok = await anonymizeCustomerAccount(c.env.DB, claims.sub);
  if (!ok) return c.json({ error: 'Cadastro não encontrado.' }, 404);

  const ttl = Math.max(60, claims.exp - Math.floor(Date.now() / 1000));
  await Promise.all([
    revokeJti(c.env.LOYALTY_KV, claims.jti, ttl),
    appendAuditLog(c.env.DB, {
      action: 'LGPD_CUSTOMER_ANONYMIZED',
      actor: 'member',
      targetRef: claims.sub.slice(0, 8),
      ipHash: await getIpHash(c)
    })
  ]);
  clearAuthCookie(c, memberCookieName(c.env));
  return c.json({ anonymized: true });
});

export { memberRoutes };

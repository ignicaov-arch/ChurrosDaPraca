import { Hono } from 'hono';
import { hmacSha256Hex, signSessionToken } from '../../domain/security.rules';
import {
  findCustomerByCode,
  findCustomerByPhoneHash,
  registerCustomerAtomic,
  type CustomerRow
} from '../../infra/d1.customers.repo';
import { assertRuntimeSecrets, type WorkerEnv } from '../../infra/env';
import { checkAndIncrementRateLimit } from '../../infra/kv.store';
import { normalizeBrPhone } from '../../shared/formatters';
import { LookupCustomerSchema, RegisterCustomerSchema } from '../../shared/schemas';
import { buildCustomerCardDto } from '../lib/cardMapper';
import {
  getClientIpBucket,
  getIpHash,
  isAllowedMutationOrigin,
  loadLivePublicConfig,
  memberCookieName,
  setAuthCookie
} from '../lib/cookies';
import { runWithIdempotency } from '../middleware/idempotency';

const publicRoutes = new Hono<{ Bindings: WorkerEnv }>();

publicRoutes.get('/health', (c) => c.json({ ok: true }));

publicRoutes.get('/public/config', async (c) => {
  const config = await loadLivePublicConfig(c.env);
  return c.json(config);
});

publicRoutes.post('/customers/register', async (c) => {
  assertRuntimeSecrets(c.env);
  if (!isAllowedMutationOrigin(c)) {
    return c.json({ error: 'Origem não autorizada.' }, 403);
  }
  const ipBucket = getClientIpBucket(c);
  const rl = await checkAndIncrementRateLimit(c.env.LOYALTY_KV, `pub-reg:${ipBucket}`, 12, 60);
  if (!rl.allowed) {
    c.header('Retry-After', String(rl.retryAfterSec));
    return c.json({ error: 'Muitas tentativas. Aguarde um instante.' }, 429);
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'JSON inválido.' }, 400);
  }

  const parsed = RegisterCustomerSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'Dados inválidos.' }, 400);
  }

  const phoneDigits = normalizeBrPhone(parsed.data.phone);
  if (!phoneDigits) {
    return c.json({ error: 'Informe um WhatsApp válido com DDD.' }, 400);
  }

  const cfg = await loadLivePublicConfig(c.env);
  if (!cfg.allowPublicRegistration) {
    return c.json({ error: 'Novos cadastros estão temporariamente pausados.' }, 403);
  }

  const ipHash = await getIpHash(c);
  const phoneHash = await hmacSha256Hex(c.env.IP_HMAC_SECRET, phoneDigits);

  return runWithIdempotency(c, `pub:${ipHash}`, parsed.data, async () => {
    const existing = await findCustomerByPhoneHash(c.env.DB, phoneHash);
    if (existing) {
      return {
        status: 409,
        body: {
          error:
            'Este número de celular já possui cadastro. Use a aba "Já tenho cadastro" para ver seus pontos.'
        }
      };
    }

    let created: CustomerRow;
    try {
      created = await registerCustomerAtomic(c.env.DB, {
        name: parsed.data.name,
        phoneDigits,
        phoneHash,
        birthDayMonth: parsed.data.birthDayMonth || null,
        welcomePoints: cfg.welcomePoints,
        ipHash
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('phone_hash') || msg.includes('UNIQUE')) {
        return {
          status: 409,
          body: {
            error:
              'Este número de celular já possui cadastro. Use a aba "Já tenho cadastro" para ver seus pontos.'
          }
        };
      }
      throw err;
    }

    const token = await signSessionToken(
      { sub: created.id, role: 'member', jti: crypto.randomUUID(), epoch: 1 },
      c.env.SESSION_SECRET,
      2592000
    );
    setAuthCookie(c, memberCookieName(c.env), token, 2592000, 'Lax');
    const card = await buildCustomerCardDto(c.env, created, false);
    return { status: 201, body: card as unknown as Record<string, unknown> };
  });
});

publicRoutes.post('/customers/lookup', async (c) => {
  assertRuntimeSecrets(c.env);
  if (!isAllowedMutationOrigin(c)) {
    return c.json({ error: 'Origem não autorizada.' }, 403);
  }
  const ipBucket = getClientIpBucket(c);
  const rl = await checkAndIncrementRateLimit(c.env.LOYALTY_KV, `pub-look:${ipBucket}`, 15, 60);
  if (!rl.allowed) {
    c.header('Retry-After', String(rl.retryAfterSec));
    return c.json({ error: 'Muitas consultas. Aguarde um instante.' }, 429);
  }

  const parsed = LookupCustomerSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'Dados inválidos.' }, 400);
  }

  let customer: CustomerRow | null = null;
  if (parsed.data.phone) {
    const digits = normalizeBrPhone(parsed.data.phone);
    if (!digits) return c.json({ error: 'WhatsApp inválido.' }, 400);
    const phoneHash = await hmacSha256Hex(c.env.IP_HMAC_SECRET, digits);
    customer = await findCustomerByPhoneHash(c.env.DB, phoneHash);
  } else if (parsed.data.loyaltyCode && parsed.data.phoneLast4) {
    const codeRl = await checkAndIncrementRateLimit(
      c.env.LOYALTY_KV,
      `pub-look-code:${parsed.data.loyaltyCode}`,
      10,
      300
    );
    if (!codeRl.allowed) {
      c.header('Retry-After', String(codeRl.retryAfterSec));
      return c.json({ error: 'Muitas tentativas para este #Número. Aguarde alguns minutos.' }, 429);
    }
    const candidate = await findCustomerByCode(c.env.DB, parsed.data.loyaltyCode);
    if (candidate && candidate.phone_e164.endsWith(parsed.data.phoneLast4)) {
      customer = candidate;
    }
  }

  if (!customer) {
    return c.json({ error: 'Cadastro não encontrado.' }, 404);
  }

  const token = await signSessionToken(
    { sub: customer.id, role: 'member', jti: crypto.randomUUID(), epoch: 1 },
    c.env.SESSION_SECRET,
    2592000
  );
  setAuthCookie(c, memberCookieName(c.env), token, 2592000, 'Lax');
  return c.json(await buildCustomerCardDto(c.env, customer, true));
});

export { publicRoutes };

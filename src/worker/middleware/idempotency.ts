import type { Context } from 'hono';
import { canonicalJsonSha256 } from '../../domain/security.rules';
import {
  claimIdempotencyKey,
  releaseIdempotencyKey,
  resolveIdempotencyKey
} from '../../infra/d1.audit.repo';
import type { WorkerEnv } from '../../infra/env';

export async function runWithIdempotency<E extends { Bindings: WorkerEnv }>(
  c: Context<E>,
  actorScope: string,
  payload: unknown,
  handler: () => Promise<{ status: number; body: Record<string, unknown> }>
): Promise<Response> {
  const key = (c.req.header('idempotency-key') || '').trim();
  if (!key) {
    const res = await handler();
    return c.json(res.body, res.status as 200);
  }

  if (key.length > 128) {
    return c.json({ error: 'Idempotency-Key inválido.' }, 400);
  }

  const reqPath = new URL(c.req.url).pathname;
  const reqHash = await canonicalJsonSha256(payload);
  const claim = await claimIdempotencyKey(c.env.DB, {
    actorScope,
    key,
    reqPath,
    reqHash
  });

  if (!claim.claimed) {
    const ex = claim.existing;
    if (!ex) {
      return c.json({ error: 'Operação concorrente em andamento.' }, 409);
    }
    if (ex.request_hash !== reqHash || ex.request_path !== reqPath) {
      return c.json({ error: 'Idempotency-Key reutilizada com payload ou rota diferente.' }, 422);
    }
    if (ex.status === 'RESOLVED' && ex.response_status && ex.response_body) {
      c.header('Idempotent-Replayed', 'true');
      return c.json(JSON.parse(ex.response_body), ex.response_status as 200);
    }
    return c.json({ error: 'Operação em processamento simultâneo.' }, 409);
  }

  try {
    const result = await handler();
    if (result.status >= 500) {
      await releaseIdempotencyKey(c.env.DB, actorScope, key);
    } else {
      await resolveIdempotencyKey(
        c.env.DB,
        actorScope,
        key,
        result.status,
        JSON.stringify(result.body)
      );
    }
    return c.json(result.body, result.status as 200);
  } catch (err) {
    await releaseIdempotencyKey(c.env.DB, actorScope, key).catch(() => {});
    throw err;
  }
}

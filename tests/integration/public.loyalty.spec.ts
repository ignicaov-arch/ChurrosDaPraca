import { describe, expect, it } from 'vitest';
import app from '../../src/worker/index';
import { createTestEnv, extractCookie } from '../helpers/testEnv';

describe('Fluxos Públicos QR Code & LGPD (D1 + KV reais)', () => {
  it('cadastra cliente com #Número de 4 dígitos, bônus de boas-vindas e zero vazamento de telefone', async () => {
    const { env, sqlite } = createTestEnv();
    const res = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/customers/register', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'cf-connecting-ip': '203.0.113.10',
          'idempotency-key': 'reg-1'
        },
        body: JSON.stringify({
          name: 'Maria Clara',
          phone: '(31) 98888-7766',
          birthDayMonth: '15/02/1995',
          acceptedPrivacy: true
        })
      }),
      env
    );

    expect(res.status).toBe(201);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body.loyaltyCode).toMatch(/^\d{4}$/);
    expect(body.maskedName).toBe('Maria C.');
    expect(body.pointsBalance).toBe(1);
    expect(JSON.stringify(body)).not.toContain('988887766');
    expect(extractCookie(res, '__Host-churros-member')).toContain('__Host-churros-member=');

    const consentCount = sqlite.prepare('SELECT COUNT(*) AS c FROM consent_logs').get() as { c: number };
    expect(consentCount.c).toBe(1);
  });

  it('garante idempotência no cadastro e bloqueia payload divergente com 422', async () => {
    const { env, sqlite } = createTestEnv();
    const payload = {
      name: 'João Pedro',
      phone: '(31) 97777-6655',
      acceptedPrivacy: true
    };
    const r1 = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/customers/register', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'idempotency-key': 'idem-abc' },
        body: JSON.stringify(payload)
      }),
      env
    );
    const r2 = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/customers/register', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'idempotency-key': 'idem-abc' },
        body: JSON.stringify(payload)
      }),
      env
    );
    const r3 = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/customers/register', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'idempotency-key': 'idem-abc' },
        body: JSON.stringify({ ...payload, name: 'Outro Nome' })
      }),
      env
    );

    expect(r1.status).toBe(201);
    expect(r2.status).toBe(201);
    expect(r2.headers.get('idempotent-replayed')).toBe('true');
    expect(r3.status).toBe(422);

    const count = sqlite.prepare('SELECT COUNT(*) AS c FROM customers').get() as { c: number };
    expect(count.c).toBe(1);
  });

  it('rejeita cadastro sem aceite LGPD ou com campos extras (Zod .strict())', async () => {
    const { env } = createTestEnv();
    const r1 = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/customers/register', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: 'Ana',
          phone: '31988881111',
          acceptedPrivacy: false
        })
      }),
      env
    );
    const r2 = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/customers/register', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: 'Ana',
          phone: '31988881111',
          acceptedPrivacy: true,
          points_balance: 999
        })
      }),
      env
    );
    const r3 = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/customers/register', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: 'Ana',
          phone: '31988881112',
          birthDayMonth: '31/02/2000',
          acceptedPrivacy: true
        })
      }),
      env
    );
    expect(r1.status).toBe(400);
    expect(r2.status).toBe(400);
    expect(r3.status).toBe(400);
  });

  it('executa exportação e anonimização LGPD Art. 18 do titular', async () => {
    const { env, sqlite } = createTestEnv();
    const reg = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/customers/register', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: 'Carlos Lima', phone: '31966665555', acceptedPrivacy: true })
      }),
      env
    );
    const cookie = extractCookie(reg, '__Host-churros-member');

    const exp = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/customers/me/export', {
        headers: { cookie }
      }),
      env
    );
    expect(exp.status).toBe(200);
    const expData = (await exp.json()) as { holder: { name: string } };
    expect(expData.holder.name).toBe('Carlos Lima');

    const del = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/customers/me', {
        method: 'DELETE',
        headers: { cookie }
      }),
      env
    );
    expect(del.status).toBe(200);

    const row = sqlite.prepare('SELECT status, name FROM customers').get() as {
      status: string;
      name: string;
    };
    expect(row.status).toBe('anonymized');
    expect(row.name).toBe('Titular Anonimizado');
  });

  it('permite consulta por WhatsApp e por #Número + 4 últimos dígitos, além de /customers/me', async () => {
    const { env } = createTestEnv();
    const reg = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/customers/register', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: 'Beatriz Rocha', phone: '31922221111', acceptedPrivacy: true })
      }),
      env
    );
    const created = (await reg.json()) as { loyaltyCode: string };

    const byPhone = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/customers/lookup', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ phone: '(31) 92222-1111' })
      }),
      env
    );
    expect(byPhone.status).toBe(200);

    const byCode = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/customers/lookup', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ loyaltyCode: created.loyaltyCode, phoneLast4: '1111' })
      }),
      env
    );
    expect(byCode.status).toBe(200);
    const cookie = extractCookie(byCode, '__Host-churros-member');

    const me = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/customers/me', { headers: { cookie } }),
      env
    );
    expect(me.status).toBe(200);

    const logout = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/customers/me/logout', {
        method: 'POST',
        headers: { cookie }
      }),
      env
    );
    expect(logout.status).toBe(200);

    // Replay do cookie após logout deve retornar 401 (jti revogado)
    const replayMe = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/customers/me', { headers: { cookie } }),
      env
    );
    expect(replayMe.status).toBe(401);

    // Cross-site Origin em lookup / delete deve retornar 403
    const crossSite = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/customers/lookup', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'https://evil.com' },
        body: JSON.stringify({ phone: '(31) 92222-1111' })
      }),
      env
    );
    expect(crossSite.status).toBe(403);

    // Rate limit por #Número barra brute-force distribuído em phoneLast4
    for (let i = 0; i < 10; i += 1) {
      await app.fetch(
        new Request('https://cupom-fidelidade.test/api/customers/lookup', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'cf-connecting-ip': `198.51.100.${i + 1}` },
          body: JSON.stringify({ loyaltyCode: created.loyaltyCode, phoneLast4: '0000' })
        }),
        env
      );
    }
    const codeBlocked = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/customers/lookup', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '198.51.100.250' },
        body: JSON.stringify({ loyaltyCode: created.loyaltyCode, phoneLast4: '1111' })
      }),
      env
    );
    expect(codeBlocked.status).toBe(429);
  });
});

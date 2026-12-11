import { describe, expect, it } from 'vitest';
import app from '../../src/worker/index';
import { createTestEnv, extractCookie } from '../helpers/testEnv';

describe('Concorrência ACID & Anti-TOCTOU (Promise.all)', () => {
  it('10 resgates simultâneos para saldo exato de 10 pontos aprovam apenas 1 e nunca negativam', async () => {
    const { env, sqlite } = createTestEnv();

    const login = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/admin/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token: '99999999999' })
      }),
      env
    );
    const { csrfToken } = (await login.json()) as { csrfToken: string };
    const cookie = extractCookie(login, '__Host-churros-admin');

    await app.fetch(
      new Request('https://cupom-fidelidade.test/api/customers/register', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: 'Luciana Souza', phone: '31944443333', acceptedPrivacy: true })
      }),
      env
    );

    const cust = sqlite.prepare('SELECT id FROM customers LIMIT 1').get() as { id: string };
    await app.fetch(
      new Request(`https://cupom-fidelidade.test/api/admin/customers/${cust.id}/points`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie, 'x-csrf-token': csrfToken },
        body: JSON.stringify({ mode: 'points', points: 9 })
      }),
      env
    );

    const calls = Array.from({ length: 10 }, () =>
      app.fetch(
        new Request(`https://cupom-fidelidade.test/api/admin/customers/${cust.id}/redeem`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', cookie, 'x-csrf-token': csrfToken },
          body: JSON.stringify({ note: 'Balcão' })
        }),
        env
      )
    );
    const responses = await Promise.all(calls);
    const statuses = responses.map((r) => r.status);
    expect(statuses.filter((s) => s === 200).length).toBe(1);
    expect(statuses.filter((s) => s === 409).length).toBe(9);

    const finalCust = sqlite
      .prepare('SELECT points_balance, total_redemptions FROM customers WHERE id = ?')
      .get(cust.id) as { points_balance: number; total_redemptions: number };
    expect(finalCust.points_balance).toBe(0);
    expect(finalCust.total_redemptions).toBe(1);
  });

  it('5 lançamentos de pontos simultâneos com mesma Idempotency-Key creditam apenas 1 vez', async () => {
    const { env, sqlite } = createTestEnv();
    const login = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/admin/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token: '99999999999' })
      }),
      env
    );
    const { csrfToken } = (await login.json()) as { csrfToken: string };
    const cookie = extractCookie(login, '__Host-churros-admin');

    await app.fetch(
      new Request('https://cupom-fidelidade.test/api/customers/register', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: 'Pedro Alves', phone: '31933332222', acceptedPrivacy: true })
      }),
      env
    );
    const cust = sqlite.prepare('SELECT id FROM customers LIMIT 1').get() as { id: string };

    const calls = Array.from({ length: 5 }, () =>
      app.fetch(
        new Request(`https://cupom-fidelidade.test/api/admin/customers/${cust.id}/points`, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            cookie,
            'x-csrf-token': csrfToken,
            'idempotency-key': 'pts-once-key'
          },
          body: JSON.stringify({ mode: 'purchase_value', purchaseCents: 3500 })
        }),
        env
      )
    );
    await Promise.all(calls);

    const finalCust = sqlite
      .prepare('SELECT points_balance FROM customers WHERE id = ?')
      .get(cust.id) as { points_balance: number };
    // 1 boas-vindas + floor(3500/1000)=3 pontos = 4 pontos
    expect(finalCust.points_balance).toBe(4);
  });
});

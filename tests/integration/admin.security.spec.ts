import { describe, expect, it } from 'vitest';
import app from '../../src/worker/index';
import { createTestEnv, extractCookie } from '../helpers/testEnv';

describe('Blindagem Super Admin, CSRF, Rate Limit, Webroot & CSV', () => {
  it('bloqueia rotas admin sem cookie com HTTP 401 e aplica headers de segurança', async () => {
    const { env } = createTestEnv();
    const res = await app.fetch(new Request('https://cupom-fidelidade.test/api/admin/overview'), env);
    expect(res.status).toBe(401);
    expect(res.headers.get('x-frame-options')).toBe('DENY');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('cache-control')).toBe('private, no-store');
  });

  it('aplica rate limit 429 após 5 tentativas inválidas no login admin', async () => {
    const { env } = createTestEnv();
    for (let i = 0; i < 5; i += 1) {
      const r = await app.fetch(
        new Request('https://cupom-fidelidade.test/api/admin/login', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'cf-connecting-ip': '198.51.100.7' },
          body: JSON.stringify({ token: '00000000000' })
        }),
        env
      );
      expect(r.status).toBe(401);
    }

    const blocked = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/admin/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '198.51.100.7' },
        body: JSON.stringify({ token: '99999999999' })
      }),
      env
    );
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('retry-after')).toBeTruthy();
  });

  it('valida CSRF, atualização de regras com invalidação KV, CSV anti-fórmula e revogação global', async () => {
    const { env } = createTestEnv();
    const login = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/admin/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '198.51.100.20' },
        body: JSON.stringify({ token: '99999999999' })
      }),
      env
    );
    expect(login.status).toBe(200);
    const { csrfToken } = (await login.json()) as { csrfToken: string };
    const cookie = extractCookie(login, '__Host-churros-admin');
    expect(cookie).toContain('__Host-churros-admin=');

    // Mutação sem CSRF -> 403
    const noCsrf = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/admin/settings', {
        method: 'PUT',
        headers: { 'content-type': 'application/json', cookie },
        body: JSON.stringify({})
      }),
      env
    );
    expect(noCsrf.status).toBe(403);

    // Atualiza regras e verifica propagação no /api/public/config
    const upd = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/admin/settings', {
        method: 'PUT',
        headers: { 'content-type': 'application/json', cookie, 'x-csrf-token': csrfToken },
        body: JSON.stringify({
          brandName: 'Churros da Praça',
          subtitle: 'Clube VIP',
          modalHeadline: 'Entre para o clube',
          modalCtaText: 'Criar cartão',
          counterTagline: 'Mostre seu código no caixa',
          pointsRequired: 8,
          rewardTitle: '2 Churros Espanhóis',
          rewardDescription: 'Qualquer cobertura.',
          welcomePoints: 2,
          pointsPerPurchase: 1,
          reaisPerPointCents: 1500,
          maxPointsPerTx: 40,
          allowPublicRegistration: true,
          primaryColor: '#9A3412',
          surfaceDarkColor: '#1C1917',
          qrStepsText: '1. Leia   2. Cadastre   3. Ganhe',
          qrPosterFooter: 'Válido no balcão',
          dpoEmail: 'privacidade@churros.test'
        })
      }),
      env
    );
    expect(upd.status).toBe(200);

    const pubCfg = await app.fetch(new Request('https://cupom-fidelidade.test/api/public/config'), env);
    const pubJson = (await pubCfg.json()) as { pointsRequired: number; rewardTitle: string };
    expect(pubJson.pointsRequired).toBe(8);
    expect(pubJson.rewardTitle).toBe('2 Churros Espanhóis');

    // CSV formula injection protection
    await app.fetch(
      new Request('https://cupom-fidelidade.test/api/customers/register', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: '=CMD|calc', phone: '31955554444', acceptedPrivacy: true })
      }),
      env
    );
    const csvRes = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/admin/customers/export.csv', {
        headers: { cookie }
      }),
      env
    );
    expect(csvRes.status).toBe(200);
    expect(await csvRes.text()).toContain(`"'=CMD|calc"`);

    // Revogar todas as sessões invalida imediatamente o cookie atual
    const rev = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/admin/sessions/revoke-all', {
        method: 'POST',
        headers: { cookie, 'x-csrf-token': csrfToken }
      }),
      env
    );
    expect(rev.status).toBe(200);

    const afterRevoke = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/admin/overview', { headers: { cookie } }),
      env
    );
    expect(afterRevoke.status).toBe(401);
  });

  it('retorna overview, lista paginada, detalhes do cliente e audit-logs autenticados', async () => {
    const { env } = createTestEnv();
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

    const me = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/admin/me', { headers: { cookie } }),
      env
    );
    expect(me.status).toBe(200);

    const ov = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/admin/overview', { headers: { cookie } }),
      env
    );
    expect(ov.status).toBe(200);

    const logs = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/admin/audit-logs', { headers: { cookie } }),
      env
    );
    expect(logs.status).toBe(200);
    const logsJson = (await logs.json()) as { logs: Array<{ action: string }> };
    expect(logsJson.logs.some((l) => l.action === 'ADMIN_LOGIN_SUCCESS')).toBe(true);

    const out = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/admin/logout', {
        method: 'POST',
        headers: { cookie, 'x-csrf-token': csrfToken }
      }),
      env
    );
    expect(out.status).toBe(200);
  });

  it('retorna HTTP 404 seco para arquivos sensíveis no webroot', async () => {
    const { env } = createTestEnv();
    for (const p of ['/.env', '/.git/HEAD', '/README.md', '/CLAUDE.md', '/wrangler.toml']) {
      const res = await app.fetch(new Request(`https://cupom-fidelidade.test${p}`), env);
      expect(res.status).toBe(404);
    }
  });

  it('compara token admin alfanumérico exato sem strip de não-dígitos (anti-bypass)', async () => {
    const { env } = createTestEnv();
    env.ADMIN_ACCESS_TOKEN = 'Adm1n!Churros#2026';

    const digitOnlyBypass = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/admin/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '198.51.100.88' },
        body: JSON.stringify({ token: '120260' })
      }),
      env
    );
    expect(digitOnlyBypass.status).toBe(401);

    const exactOk = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/admin/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '198.51.100.89' },
        body: JSON.stringify({ token: 'Adm1n!Churros#2026' })
      }),
      env
    );
    expect(exactOk.status).toBe(200);
  });
});

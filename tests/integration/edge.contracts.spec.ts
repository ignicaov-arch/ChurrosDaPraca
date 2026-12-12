import { describe, expect, it } from 'vitest';
import {
  formatBirthDateInput,
  formatBrPhoneInput,
  formatBrlCents,
  formatDatePtBr,
  isValidBrBirthDate,
  maskBrPhone,
  maskCustomerName
} from '../../src/shared/formatters';
import { detectImageMimeFromMagicBytes, validateMediaKey } from '../../src/domain/media.rules';
import app from '../../src/worker/index';
import { createTestEnv, extractCookie } from '../helpers/testEnv';

describe('Contratos de Borda HTTP, CORS, Magic Bytes & Formatadores', () => {
  it('valida preflight CORS estrito e bloqueia Origin externo', async () => {
    const { env } = createTestEnv();
    const ok = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/public/config', {
        method: 'OPTIONS',
        headers: { origin: 'https://cupom-fidelidade.test' }
      }),
      env
    );
    expect(ok.status).toBe(204);
    expect(ok.headers.get('access-control-allow-origin')).toBe('https://cupom-fidelidade.test');

    const evil = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/public/config', {
        method: 'OPTIONS',
        headers: { origin: 'https://evil.com' }
      }),
      env
    );
    expect(evil.status).toBe(403);
  });

  it('retorna 404 em rota API inexistente e em cliente inexistente', async () => {
    const { env } = createTestEnv();
    const notFound = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/nao-existe'),
      env
    );
    expect(notFound.status).toBe(404);

    const login = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/admin/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token: '99999999999' })
      }),
      env
    );
    const cookie = extractCookie(login, '__Host-churros-admin');
    const missingCust = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/admin/customers/id-inexistente', {
        headers: { cookie }
      }),
      env
    );
    expect(missingCust.status).toBe(404);
  });

  it('detecta magic bytes JPEG/WebP e rejeita chaves de mídia inválidas', () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
    expect(detectImageMimeFromMagicBytes(jpeg)).toBe('image/jpeg');
    expect(detectImageMimeFromMagicBytes(webp)).toBe('image/webp');
    expect(detectImageMimeFromMagicBytes(new Uint8Array([1, 2]))).toBeNull();
    expect(validateMediaKey('defaults/churros-hero.webp')).toBe('defaults/churros-hero.webp');
    expect(validateMediaKey('../secret.txt')).toBeNull();
  });

  it('formata moeda BRL, telefone, máscara de nome e data PT-BR', () => {
    expect(formatBrlCents(1550)).toContain('15,50');
    expect(formatBrPhoneInput('31988887777')).toBe('(31) 98888-7777');
    expect(maskBrPhone('31988887777')).toBe('(31) *****-7777');
    expect(maskCustomerName('João')).toBe('João');
    expect(formatDatePtBr('2026-12-11T23:00:00Z')).toMatch(/\d{2}\/\d{2}/);
    expect(formatBirthDateInput('1502')).toBe('15/02');
    expect(formatBirthDateInput('15021995')).toBe('15/02/1995');
    expect(isValidBrBirthDate('15/02/1995')).toBe(true);
    expect(isValidBrBirthDate('31/02/2000')).toBe(false);
  });

  it('cobre filtros de busca admin, duplicidade de telefone, limites de pontos e auth 401', async () => {
    const { env, sqlite } = createTestEnv();

    const noMe = await app.fetch(new Request('https://cupom-fidelidade.test/api/customers/me'), env);
    expect(noMe.status).toBe(401);

    const badMe = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/customers/me', {
        headers: { cookie: '__Host-churros-member=invalid.token.here' }
      }),
      env
    );
    expect(badMe.status).toBe(401);

    const reg1 = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/customers/register', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: 'Marcos Silva', phone: '5531911112222', acceptedPrivacy: true })
      }),
      env
    );
    expect(reg1.status).toBe(201);

    const regDup = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/customers/register', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: 'Marcos Silva', phone: '31911112222', acceptedPrivacy: true })
      }),
      env
    );
    expect(regDup.status).toBe(409);

    const notFoundLook = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/customers/lookup', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ phone: '31900000000' })
      }),
      env
    );
    expect(notFoundLook.status).toBe(404);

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
    const cust = sqlite.prepare('SELECT id FROM customers LIMIT 1').get() as { id: string };

    const tooMany = await app.fetch(
      new Request(`https://cupom-fidelidade.test/api/admin/customers/${cust.id}/points`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie, 'x-csrf-token': csrfToken },
        body: JSON.stringify({ mode: 'points', points: 100 })
      }),
      env
    );
    expect(tooMany.status).toBe(400);

    const lowPurchase = await app.fetch(
      new Request(`https://cupom-fidelidade.test/api/admin/customers/${cust.id}/points`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie, 'x-csrf-token': csrfToken },
        body: JSON.stringify({ mode: 'purchase_value', purchaseCents: 500 })
      }),
      env
    );
    expect(lowPurchase.status).toBe(400);

    const searchList = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/admin/customers?search=Marcos&filter=all', {
        headers: { cookie }
      }),
      env
    );
    expect(searchList.status).toBe(200);
    expect(((await searchList.json()) as { customers: unknown[] }).customers.length).toBe(1);

    const emptyUpload = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/admin/media/upload', {
        method: 'POST',
        headers: { cookie, 'x-csrf-token': csrfToken },
        body: new FormData()
      }),
      env
    );
    expect(emptyUpload.status).toBe(400);

    const readyList = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/admin/customers?filter=ready', {
        headers: { cookie }
      }),
      env
    );
    expect(readyList.status).toBe(200);

    const admSettings = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/admin/settings', {
        headers: { cookie }
      }),
      env
    );
    expect(admSettings.status).toBe(200);

    const noExp = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/customers/me/export'),
      env
    );
    expect(noExp.status).toBe(401);

    const noDel = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/customers/me', { method: 'DELETE' }),
      env
    );
    expect(noDel.status).toBe(401);

    const health = await app.fetch(new Request('https://cupom-fidelidade.test/api/health'), env);
    expect(health.status).toBe(200);

    const cfg1 = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/public/config'),
      env
    );
    const cfg2 = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/public/config'),
      env
    );
    expect(cfg1.status).toBe(200);
    expect(cfg2.status).toBe(200);

    const badJson = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/customers/register', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{invalid-json'
      }),
      env
    );
    expect(badJson.status).toBe(400);

    const missingMedia = await app.fetch(
      new Request('https://cupom-fidelidade.test/media/backgrounds/nao-existe.webp'),
      env
    );
    expect(missingMedia.status).toBe(404);

    const subpathCfg = await app.fetch(
      new Request('https://cupom-fidelidade.test/cupom/api/public/config'),
      env
    );
    expect(subpathCfg.status).toBe(200);
    const subpathJson = (await subpathCfg.json()) as { qrPublicUrl: string };
    expect(subpathJson.qrPublicUrl).toBe('https://cupom-fidelidade.test/cupom?balcao=1');

    const subpathEnv = await app.fetch(
      new Request('https://cupom-fidelidade.test/cupom/.env'),
      env
    );
    expect(subpathEnv.status).toBe(404);

    const adminSubpathEnv = await app.fetch(
      new Request('https://cupom-fidelidade.test/adminchurros/.env'),
      env
    );
    expect(adminSubpathEnv.status).toBe(404);

    const wwwRedirect = await app.fetch(
      new Request('https://www.igshub.com.br/cupom?balcao=1'),
      env
    );
    expect(wwwRedirect.status).toBe(301);
    expect(wwwRedirect.headers.get('location')).toBe('https://igshub.com.br/cupom?balcao=1');
  });
});

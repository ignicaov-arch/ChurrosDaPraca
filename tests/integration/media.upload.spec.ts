import { describe, expect, it } from 'vitest';
import app from '../../src/worker/index';
import { createTestEnv, extractCookie } from '../helpers/testEnv';

const VALID_PNG_BYTES = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52
]);

describe('Upload de Mídia R2 & Magic Bytes', () => {
  it('aceita PNG válido, rejeita SVG malicioso com 415 e bloqueia path traversal', async () => {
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

    const badForm = new FormData();
    badForm.append(
      'file',
      new File(['<svg onload="alert(1)"></svg>'], 'fake.png', { type: 'image/png' })
    );
    const badRes = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/admin/media/upload', {
        method: 'POST',
        headers: { cookie, 'x-csrf-token': csrfToken },
        body: badForm
      }),
      env
    );
    expect(badRes.status).toBe(415);

    const okForm = new FormData();
    okForm.append('file', new File([VALID_PNG_BYTES], 'churros.png', { type: 'image/png' }));
    const okRes = await app.fetch(
      new Request('https://cupom-fidelidade.test/api/admin/media/upload', {
        method: 'POST',
        headers: { cookie, 'x-csrf-token': csrfToken },
        body: okForm
      }),
      env
    );
    expect(okRes.status).toBe(201);
    const { heroImageKey } = (await okRes.json()) as { heroImageKey: string };

    const getMedia = await app.fetch(
      new Request(`https://cupom-fidelidade.test/media/${heroImageKey}`),
      env
    );
    expect(getMedia.status).toBe(200);
    expect(getMedia.headers.get('x-content-type-options')).toBe('nosniff');

    const traversal = await app.fetch(
      new Request('https://cupom-fidelidade.test/media/../../.env'),
      env
    );
    expect(traversal.status).toBe(404);

    const logoForm = new FormData();
    logoForm.append('file', new File([VALID_PNG_BYTES], 'logo.png', { type: 'image/png' }));
    logoForm.append('target', 'logo');
    const logoRes = await app.fetch(
      new Request('https://cupom-fidelidade.test/cupom/api/admin/media/upload', {
        method: 'POST',
        headers: { cookie, 'x-csrf-token': csrfToken },
        body: logoForm
      }),
      env
    );
    expect(logoRes.status).toBe(201);
    const logoJson = (await logoRes.json()) as { logoImageKey: string };
    expect(logoJson.logoImageKey).toContain('backgrounds/');

    const resetLogo = await app.fetch(
      new Request('https://cupom-fidelidade.test/cupom/api/admin/media/logo', {
        method: 'DELETE',
        headers: { cookie, 'x-csrf-token': csrfToken }
      }),
      env
    );
    expect(resetLogo.status).toBe(200);
  });
});

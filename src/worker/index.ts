import { Hono } from 'hono';
import type { WorkerEnv } from '../infra/env';
import { securityHeadersMiddleware } from './middleware/securityHeaders';
import { adminAuthRoutes } from './routes/admin.auth.routes';
import { adminLoyaltyRoutes } from './routes/admin.loyalty.routes';
import { adminSettingsRoutes } from './routes/admin.settings.routes';
import { mediaRoutes } from './routes/media.routes';
import { memberRoutes } from './routes/member.routes';
import { publicRoutes } from './routes/public.routes';

const app = new Hono<{ Bindings: WorkerEnv }>();

const BLOCKED_PATH_RE =
  /^\/(?:\.(?!well-known\/).*|.*\.(?:md|env|sql|map|bak|pem|key|dump|log)|wrangler\.toml|package(?:-lock)?\.json|tsconfig\.json|docs\/security-audit\/.*|(?:src|migrations|tests)\/.*)$/i;

const SPA_PAGES = new Set([
  '/',
  '/cupom',
  '/cupom/',
  '/cupom/privacidade',
  '/privacidade',
  '/adminchurros',
  '/adminchurros/',
  '/admin'
]);

app.use('*', securityHeadersMiddleware);

app.all('*', async (c, next) => {
  const url = new URL(c.req.url);
  if (url.hostname === 'www.igshub.com.br') {
    return c.redirect(`https://igshub.com.br${url.pathname}${url.search}`, 301);
  }
  if (url.hostname.endsWith('.workers.dev') && c.env.APP_PUBLIC_URL.startsWith('https://igshub.com.br')) {
    const dest = url.pathname.startsWith('/admin')
      ? 'https://igshub.com.br/adminchurros'
      : 'https://igshub.com.br/cupom';
    return c.redirect(`${dest}${url.search}`, 301);
  }
  const stripped = url.pathname.replace(/^\/(?:cupom|adminchurros)(?=\/|$)/, '') || '/';
  if (BLOCKED_PATH_RE.test(url.pathname) || BLOCKED_PATH_RE.test(stripped)) {
    return c.text('Not Found', 404);
  }
  await next();
  return;
});

for (const prefix of ['/cupom/api', '/api']) {
  app.route(prefix, publicRoutes);
  app.route(prefix, memberRoutes);
  app.route(`${prefix}/admin`, adminAuthRoutes);
  app.route(`${prefix}/admin`, adminLoyaltyRoutes);
  app.route(`${prefix}/admin`, adminSettingsRoutes);
}

app.route('/cupom/media', mediaRoutes);
app.route('/media', mediaRoutes);

app.all('/cupom/api/*', (c) => c.json({ error: 'Rota não encontrada.' }, 404));
app.all('/api/*', (c) => c.json({ error: 'Rota não encontrada.' }, 404));

function toMutableResponse(res: Response, cacheControl?: string): Response {
  const headers = new Headers(res.headers);
  if (cacheControl) headers.set('Cache-Control', cacheControl);
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers
  });
}

app.get('*', async (c) => {
  if (!c.env.ASSETS) return c.text('Not Found', 404);
  const url = new URL(c.req.url);
  if (SPA_PAGES.has(url.pathname)) {
    const indexReq = new Request(new URL('/index.html', url.origin).toString(), {
      method: c.req.method,
      headers: c.req.raw.headers
    });
    const htmlRes = await c.env.ASSETS.fetch(indexReq);
    return toMutableResponse(htmlRes, 'public, max-age=0, must-revalidate');
  }
  const assetUrl = url.pathname.startsWith('/cupom/assets/')
    ? new URL(`/assets/${url.pathname.slice('/cupom/assets/'.length)}`, url.origin).toString()
    : c.req.url;
  const assetRes = await c.env.ASSETS.fetch(new Request(assetUrl, { method: c.req.method, headers: c.req.raw.headers }));
  if (assetRes.status === 404) return c.text('Not Found', 404);
  const cacheHeader = url.pathname.includes('/assets/') ? 'public, max-age=31536000, immutable' : undefined;
  return toMutableResponse(assetRes, cacheHeader);
});

app.onError((err, c) => {
  const reqId = crypto.randomUUID().slice(0, 8);
  console.error(`[worker-error:${reqId}]`, err instanceof Error ? err.message : 'unknown');
  return c.json({ error: 'Erro interno no servidor.', requestId: reqId }, 500);
});

export default app;

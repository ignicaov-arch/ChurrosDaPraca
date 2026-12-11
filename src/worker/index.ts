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
  /^\/(?:\.(?!well-known\/).*|.*\.(?:md|env|sql|map|bak|pem|key|dump|log)|wrangler\.toml|package(?:-lock)?\.json|tsconfig\.json|(?:src|migrations|tests|docs\/security-audit)\/.*)$/i;

const SPA_PAGES = new Set(['/', '/admin', '/privacidade']);

app.use('*', securityHeadersMiddleware);

app.all('*', async (c, next) => {
  const pathname = new URL(c.req.url).pathname;
  if (BLOCKED_PATH_RE.test(pathname)) {
    return c.text('Not Found', 404);
  }
  await next();
  return;
});

app.route('/api', publicRoutes);
app.route('/api', memberRoutes);
app.route('/api/admin', adminAuthRoutes);
app.route('/api/admin', adminLoyaltyRoutes);
app.route('/api/admin', adminSettingsRoutes);
app.route('/media', mediaRoutes);

app.all('/api/*', (c) => c.json({ error: 'Rota não encontrada.' }, 404));

app.get('*', async (c) => {
  if (!c.env.ASSETS) {
    return c.text('Not Found', 404);
  }
  const url = new URL(c.req.url);
  if (SPA_PAGES.has(url.pathname)) {
    const indexReq = new Request(new URL('/index.html', url.origin).toString(), {
      method: c.req.method,
      headers: c.req.raw.headers
    });
    const htmlRes = await c.env.ASSETS.fetch(indexReq);
    return new Response(htmlRes.body, {
      status: htmlRes.status,
      statusText: htmlRes.statusText,
      headers: new Headers(htmlRes.headers)
    });
  }
  const assetRes = await c.env.ASSETS.fetch(c.req.raw);
  if (assetRes.status === 404) {
    return c.text('Not Found', 404);
  }
  return new Response(assetRes.body, {
    status: assetRes.status,
    statusText: assetRes.statusText,
    headers: new Headers(assetRes.headers)
  });
});

app.onError((err, c) => {
  const reqId = crypto.randomUUID().slice(0, 8);
  console.error(`[worker-error:${reqId}]`, err instanceof Error ? err.message : 'unknown');
  return c.json({ error: 'Erro interno no servidor.', requestId: reqId }, 500);
});

export default app;

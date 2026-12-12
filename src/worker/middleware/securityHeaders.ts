import type { MiddlewareHandler } from 'hono';
import type { WorkerEnv } from '../../infra/env';

const CSP_VALUE = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'"
].join('; ');

export const securityHeadersMiddleware: MiddlewareHandler<{ Bindings: WorkerEnv }> = async (c, next) => {
  const origin = c.req.header('origin');
  let allowedOrigin = '';
  try {
    allowedOrigin = new URL(c.env.APP_PUBLIC_URL).origin;
  } catch {
    allowedOrigin = '';
  }

  if (c.req.method === 'OPTIONS') {
    if (origin && allowedOrigin && origin === allowedOrigin) {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': allowedOrigin,
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, X-CSRF-Token, Idempotency-Key',
          'Access-Control-Allow-Credentials': 'true',
          Vary: 'Origin'
        }
      });
    }
    return new Response(null, { status: 403 });
  }

  await next();

  const h = c.res.headers;
  h.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  h.set('X-Content-Type-Options', 'nosniff');
  h.set('X-Frame-Options', 'DENY');
  h.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  h.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  h.set('Cross-Origin-Opener-Policy', 'same-origin');
  h.set('X-Permitted-Cross-Domain-Policies', 'none');
  h.set('Content-Security-Policy', CSP_VALUE);

  const reqPath = new URL(c.req.url).pathname;
  if (reqPath.startsWith('/api/') || reqPath.startsWith('/cupom/api/')) {
    h.set('Cache-Control', 'private, no-store');
    h.set('Cross-Origin-Resource-Policy', 'same-origin');
  }
  if (
    reqPath.startsWith('/admin') ||
    reqPath.startsWith('/adminchurros') ||
    reqPath.startsWith('/api/admin') ||
    reqPath.startsWith('/cupom/api/admin')
  ) {
    h.set('X-Robots-Tag', 'noindex, nofollow');
  }
  if (origin && allowedOrigin && origin === allowedOrigin) {
    h.set('Access-Control-Allow-Origin', allowedOrigin);
    h.set('Access-Control-Allow-Credentials', 'true');
    h.append('Vary', 'Origin');
  }
  return;
};

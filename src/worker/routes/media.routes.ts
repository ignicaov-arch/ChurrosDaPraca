import { Hono } from 'hono';
import { validateMediaKey } from '../../domain/media.rules';
import type { WorkerEnv } from '../../infra/env';
import { getMediaFromR2 } from '../../infra/r2.media.repo';

const mediaRoutes = new Hono<{ Bindings: WorkerEnv }>();

mediaRoutes.get('/*', async (c) => {
  const fullPath = new URL(c.req.url).pathname;
  const rawKey = fullPath.replace(/^\/(?:cupom\/)?media\//, '');
  const safeKey = validateMediaKey(rawKey);
  if (!safeKey) {
    return c.json({ error: 'Recurso inválido.' }, 400);
  }

  const obj = await getMediaFromR2(c.env.MEDIA_BUCKET, safeKey);
  if (obj) {
    return new Response(obj.body, {
      status: 200,
      headers: {
        'Content-Type': obj.contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff'
      }
    });
  }

  if (safeKey === 'defaults/churros-hero.webp' && c.env.ASSETS) {
    const fallbackUrl = new URL('/cupom/images/churros-hero.webp', c.req.url);
    return c.env.ASSETS.fetch(new Request(fallbackUrl.toString()));
  }

  return c.json({ error: 'Imagem não encontrada.' }, 404);
});

export { mediaRoutes };

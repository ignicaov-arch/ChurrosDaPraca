import { Hono } from 'hono';
import { appendAuditLog, listRecentAuditLogs } from '../../infra/d1.audit.repo';
import {
  getProgramSettings,
  updateHeroImageKey,
  updateLogoImageKey,
  updateProgramSettings
} from '../../infra/d1.settings.repo';
import type { WorkerEnv } from '../../infra/env';
import { invalidatePublicConfig, setCachedPublicConfig } from '../../infra/kv.store';
import { uploadValidatedImageToR2 } from '../../infra/r2.media.repo';
import { UpdateSettingsSchema } from '../../shared/schemas';
import { getIpHash } from '../lib/cookies';
import { requireAdminAuth, type AdminVariables } from '../middleware/adminAuth';

const adminSettingsRoutes = new Hono<{ Bindings: WorkerEnv; Variables: AdminVariables }>();

adminSettingsRoutes.use('*', requireAdminAuth);

adminSettingsRoutes.get('/settings', async (c) => {
  const settings = await getProgramSettings(c.env.DB, c.env.APP_PUBLIC_URL);
  return c.json(settings);
});

adminSettingsRoutes.put('/settings', async (c) => {
  const parsed = UpdateSettingsSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'Configuração inválida.' }, 400);
  }

  const updated = await updateProgramSettings(c.env.DB, parsed.data, c.env.APP_PUBLIC_URL);
  await invalidatePublicConfig(c.env.LOYALTY_KV);
  await setCachedPublicConfig(c.env.LOYALTY_KV, updated);

  await appendAuditLog(c.env.DB, {
    action: 'ADMIN_SETTINGS_UPDATED',
    actor: 'super-admin',
    ipHash: await getIpHash(c),
    metadata: { pointsRequired: updated.pointsRequired, rewardTitle: updated.rewardTitle }
  });

  return c.json(updated);
});

adminSettingsRoutes.post('/media/upload', async (c) => {
  const formData = await c.req.formData().catch(() => null);
  const file = formData?.get('file');
  const rawTarget = formData?.get('target');
  const target = rawTarget === 'logo' ? 'logo' : 'hero';

  if (!file || typeof file === 'string') {
    return c.json({ error: 'Envie um arquivo de imagem no campo file.' }, 400);
  }

  const rawBytes = await file.arrayBuffer();
  const uploaded = await uploadValidatedImageToR2(c.env.MEDIA_BUCKET, rawBytes);
  if ('error' in uploaded) {
    return c.json({ error: uploaded.error }, uploaded.status);
  }

  if (target === 'logo') {
    await updateLogoImageKey(c.env.DB, uploaded.key);
  } else {
    await updateHeroImageKey(c.env.DB, uploaded.key);
  }
  await invalidatePublicConfig(c.env.LOYALTY_KV);

  await appendAuditLog(c.env.DB, {
    action: target === 'logo' ? 'ADMIN_LOGO_IMAGE_UPDATED' : 'ADMIN_HERO_IMAGE_UPDATED',
    actor: 'super-admin',
    targetRef: uploaded.key,
    ipHash: await getIpHash(c)
  });

  return c.json(
    target === 'logo'
      ? { logoImageKey: uploaded.key, mime: uploaded.mime }
      : { heroImageKey: uploaded.key, mime: uploaded.mime },
    201
  );
});

adminSettingsRoutes.delete('/media/logo', async (c) => {
  await updateLogoImageKey(c.env.DB, '');
  await invalidatePublicConfig(c.env.LOYALTY_KV);
  await appendAuditLog(c.env.DB, {
    action: 'ADMIN_LOGO_IMAGE_UPDATED',
    actor: 'super-admin',
    targetRef: 'default-icon',
    ipHash: await getIpHash(c)
  });
  return c.json({ logoImageKey: '' });
});

adminSettingsRoutes.get('/audit-logs', async (c) => {
  const logs = await listRecentAuditLogs(c.env.DB, 50);
  return c.json({ logs });
});

export { adminSettingsRoutes };

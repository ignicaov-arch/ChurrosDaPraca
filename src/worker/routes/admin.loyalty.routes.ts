import { Hono } from 'hono';
import { computePointsFromPurchase } from '../../domain/loyalty.rules';
import { appendAuditLog, getOverviewMetrics } from '../../infra/d1.audit.repo';
import {
  findCustomerById,
  listCustomersPaginated,
  toAdminCustomerDto
} from '../../infra/d1.customers.repo';
import {
  awardPointsAtomic,
  getCustomerHistory,
  redeemRewardAtomic
} from '../../infra/d1.ledger.repo';
import type { WorkerEnv } from '../../infra/env';
import { sanitizeCsvCell } from '../../shared/formatters';
import {
  AwardPointsSchema,
  CustomerSearchQuerySchema,
  RedeemRewardSchema,
  UuidParamSchema
} from '../../shared/schemas';
import { getIpHash, loadLivePublicConfig } from '../lib/cookies';
import { requireAdminAuth, type AdminVariables } from '../middleware/adminAuth';
import { runWithIdempotency } from '../middleware/idempotency';

const adminLoyaltyRoutes = new Hono<{ Bindings: WorkerEnv; Variables: AdminVariables }>();

adminLoyaltyRoutes.use('*', requireAdminAuth);

adminLoyaltyRoutes.get('/overview', async (c) => {
  const cfg = await loadLivePublicConfig(c.env);
  const metrics = await getOverviewMetrics(c.env.DB, cfg.pointsRequired);
  return c.json(metrics);
});

adminLoyaltyRoutes.get('/customers', async (c) => {
  const parsed = CustomerSearchQuerySchema.safeParse(c.req.query());
  if (!parsed.success) return c.json({ error: 'Parâmetros inválidos.' }, 400);

  const cfg = await loadLivePublicConfig(c.env);
  const rows = await listCustomersPaginated(c.env.DB, {
    ...parsed.data,
    pointsRequired: cfg.pointsRequired
  });
  return c.json({
    customers: rows.map(toAdminCustomerDto),
    pointsRequired: cfg.pointsRequired
  });
});

adminLoyaltyRoutes.get('/customers/export.csv', async (c) => {
  const cfg = await loadLivePublicConfig(c.env);
  const rows = await listCustomersPaginated(c.env.DB, {
    search: '',
    filter: 'all',
    pointsRequired: cfg.pointsRequired,
    limit: 50,
    offset: 0
  });
  const header = ['Codigo', 'Nome', 'Telefone', 'Pontos', 'Acumulado', 'Resgates', 'Cadastro'].join(',');
  const lines = rows.map((r) =>
    [
      sanitizeCsvCell(`#${r.loyalty_code}`),
      sanitizeCsvCell(r.name),
      sanitizeCsvCell(r.phone_e164),
      sanitizeCsvCell(r.points_balance),
      sanitizeCsvCell(r.lifetime_points),
      sanitizeCsvCell(r.total_redemptions),
      sanitizeCsvCell(r.created_at)
    ].join(',')
  );
  const csv = [header, ...lines].join('\r\n');
  return new Response(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="clientes-fidelidade.csv"',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff'
    }
  });
});

adminLoyaltyRoutes.get('/customers/:id', async (c) => {
  const idCheck = UuidParamSchema.safeParse(c.req.param('id'));
  if (!idCheck.success) return c.json({ error: 'Cliente não encontrado.' }, 404);
  const customer = await findCustomerById(c.env.DB, idCheck.data);
  if (!customer || customer.status !== 'active') {
    return c.json({ error: 'Cliente não encontrado.' }, 404);
  }
  const history = await getCustomerHistory(c.env.DB, customer.id, 30);
  return c.json({
    ...toAdminCustomerDto(customer),
    ledger: history.ledger,
    redemptions: history.redemptions
  });
});

adminLoyaltyRoutes.post('/customers/:id/points', async (c) => {
  const idCheck = UuidParamSchema.safeParse(c.req.param('id'));
  if (!idCheck.success) return c.json({ error: 'Cliente não encontrado.' }, 404);
  const customerId = idCheck.data;
  const parsed = AwardPointsSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'Dados inválidos.' }, 400);
  }

  const cfg = await loadLivePublicConfig(c.env);
  let deltaPoints = 0;
  let purchaseCents: number | null = null;

  if (parsed.data.mode === 'purchase_value') {
    purchaseCents = parsed.data.purchaseCents ?? 0;
    deltaPoints = computePointsFromPurchase(purchaseCents, cfg.reaisPerPointCents);
    if (deltaPoints <= 0) {
      return c.json({ error: 'Valor da compra ainda não atinge 1 ponto.' }, 400);
    }
  } else {
    deltaPoints = parsed.data.points ?? 0;
  }

  if (Math.abs(deltaPoints) > cfg.maxPointsPerTx) {
    return c.json({ error: `Limite máximo por lançamento: ${cfg.maxPointsPerTx} pontos.` }, 400);
  }

  const ipHash = await getIpHash(c);
  return runWithIdempotency(c, `adm:${customerId}`, parsed.data, async () => {
    const result = await awardPointsAtomic(c.env.DB, {
      customerId,
      deltaPoints,
      purchaseCents,
      kind: deltaPoints > 0 ? 'earn' : 'adjust',
      note: parsed.data.note || (purchaseCents ? 'Pontuação por compra' : 'Lançamento balcão'),
      actor: 'super-admin'
    });

    if (!result) {
      return { status: 404, body: { error: 'Cliente não encontrado ou saldo insuficiente para estorno.' } };
    }

    await appendAuditLog(c.env.DB, {
      action: 'ADMIN_POINTS_UPDATED',
      actor: 'super-admin',
      targetRef: customerId.slice(0, 8),
      ipHash,
      metadata: { deltaPoints, purchaseCents }
    });
    return { status: 200, body: result };
  });
});

adminLoyaltyRoutes.post('/customers/:id/redeem', async (c) => {
  const idCheck = UuidParamSchema.safeParse(c.req.param('id'));
  if (!idCheck.success) return c.json({ error: 'Cliente não encontrado.' }, 404);
  const customerId = idCheck.data;
  const parsed = RedeemRewardSchema.safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) return c.json({ error: 'Dados inválidos.' }, 400);

  const cfg = await loadLivePublicConfig(c.env);
  const ipHash = await getIpHash(c);

  return runWithIdempotency(c, `adm-redeem:${customerId}`, parsed.data, async () => {
    const existing = await findCustomerById(c.env.DB, customerId);
    if (!existing || existing.status !== 'active') {
      return { status: 404, body: { error: 'Cliente não encontrado.' } };
    }

    const redeemed = await redeemRewardAtomic(c.env.DB, {
      customerId,
      pointsCost: cfg.pointsRequired,
      rewardTitle: cfg.rewardTitle,
      note: parsed.data.note || '',
      actor: 'super-admin'
    });

    if (!redeemed) {
      return { status: 409, body: { error: 'Pontos insuficientes para resgate.' } };
    }

    await appendAuditLog(c.env.DB, {
      action: 'ADMIN_REWARD_REDEEMED',
      actor: 'super-admin',
      targetRef: redeemed.receiptCode,
      ipHash,
      metadata: { pointsCost: cfg.pointsRequired }
    });
    return { status: 200, body: redeemed };
  });
});

export { adminLoyaltyRoutes };

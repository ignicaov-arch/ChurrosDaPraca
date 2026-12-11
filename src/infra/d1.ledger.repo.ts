import { generateReceiptCode } from '../domain/loyalty.rules';
import type { LedgerEntryDto, RedemptionDto } from '../shared/types';

export async function getCustomerHistory(
  db: D1Database,
  customerId: string,
  limit = 20
): Promise<{ ledger: LedgerEntryDto[]; redemptions: RedemptionDto[] }> {
  const [ledgerRes, redRes] = await Promise.all([
    db
      .prepare(
        `SELECT id, delta_points AS deltaPoints, balance_after AS balanceAfter,
                purchase_cents AS purchaseCents, kind, note, created_at AS createdAt
         FROM point_ledger WHERE customer_id = ? ORDER BY created_at DESC LIMIT ?`
      )
      .bind(customerId, limit)
      .all<LedgerEntryDto>(),
    db
      .prepare(
        `SELECT id, receipt_code AS receiptCode, points_spent AS pointsSpent,
                reward_title_snapshot AS rewardTitleSnapshot, created_at AS createdAt
         FROM redemptions WHERE customer_id = ? ORDER BY created_at DESC LIMIT ?`
      )
      .bind(customerId, limit)
      .all<RedemptionDto>()
  ]);
  return { ledger: ledgerRes.results, redemptions: redRes.results };
}

export async function awardPointsAtomic(
  db: D1Database,
  params: {
    customerId: string;
    deltaPoints: number;
    purchaseCents: number | null;
    kind: 'earn' | 'adjust';
    note: string;
    actor: string;
  }
): Promise<{ pointsBalance: number; lifetimePoints: number } | null> {
  const now = new Date().toISOString();
  const lifetimeGain = params.deltaPoints > 0 ? params.deltaPoints : 0;
  const updated = await db
    .prepare(
      `UPDATE customers
       SET points_balance = points_balance + ?,
           lifetime_points = lifetime_points + ?,
           updated_at = ?
       WHERE id = ? AND status = 'active' AND points_balance + ? >= 0
       RETURNING points_balance, lifetime_points`
    )
    .bind(params.deltaPoints, lifetimeGain, now, params.customerId, params.deltaPoints)
    .first<{ points_balance: number; lifetime_points: number }>();

  if (!updated) return null;

  await db
    .prepare(
      `INSERT INTO point_ledger (id, customer_id, delta_points, balance_after, purchase_cents, kind, note, actor, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      crypto.randomUUID(),
      params.customerId,
      params.deltaPoints,
      updated.points_balance,
      params.purchaseCents,
      params.kind,
      params.note,
      params.actor,
      now
    )
    .run();

  return { pointsBalance: updated.points_balance, lifetimePoints: updated.lifetime_points };
}

export async function redeemRewardAtomic(
  db: D1Database,
  params: {
    customerId: string;
    pointsCost: number;
    rewardTitle: string;
    note: string;
    actor: string;
  }
): Promise<{ receiptCode: string; pointsBalance: number } | null> {
  const now = new Date().toISOString();
  const updated = await db
    .prepare(
      `UPDATE customers
       SET points_balance = points_balance - ?,
           total_redemptions = total_redemptions + 1,
           updated_at = ?
       WHERE id = ? AND status = 'active' AND points_balance >= ?
       RETURNING points_balance`
    )
    .bind(params.pointsCost, now, params.customerId, params.pointsCost)
    .first<{ points_balance: number }>();

  if (!updated) return null;

  const receiptCode = generateReceiptCode();
  const ledgerNote = params.note ? `Resgate ${receiptCode}: ${params.note}` : `Resgate ${receiptCode}`;
  await db.batch([
    db
      .prepare(
        `INSERT INTO redemptions (id, receipt_code, customer_id, points_spent, reward_title_snapshot, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .bind(crypto.randomUUID(), receiptCode, params.customerId, params.pointsCost, params.rewardTitle, now),
    db
      .prepare(
        `INSERT INTO point_ledger (id, customer_id, delta_points, balance_after, purchase_cents, kind, note, actor, created_at)
         VALUES (?, ?, ?, ?, NULL, 'redeem', ?, ?, ?)`
      )
      .bind(crypto.randomUUID(), params.customerId, -params.pointsCost, updated.points_balance, ledgerNote, params.actor, now)
  ]);

  return { receiptCode, pointsBalance: updated.points_balance };
}

export async function anonymizeCustomerAccount(db: D1Database, customerId: string): Promise<boolean> {
  const now = new Date().toISOString();
  const res = await db
    .prepare(
      `UPDATE customers
       SET name = 'Titular Anonimizado',
           phone_e164 = ?,
           phone_hash = ?,
           birth_day_month = NULL,
           notes = '',
           status = 'anonymized',
           updated_at = ?
       WHERE id = ? AND status = 'active'`
    )
    .bind(`anon-${customerId.slice(0, 8)}`, `anon-hash-${customerId}`, now, customerId)
    .run();
  return (res.meta?.changes ?? 0) > 0;
}

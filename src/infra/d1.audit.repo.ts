import type { AdminOverviewDto, AuditLogDto } from '../shared/types';

export async function appendAuditLog(
  db: D1Database,
  params: {
    action: string;
    actor: string;
    targetRef?: string;
    ipHash: string;
    metadata?: Record<string, unknown>;
  }
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO audit_logs (id, action, actor, target_ref, ip_hash, metadata_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      crypto.randomUUID(),
      params.action,
      params.actor,
      params.targetRef ?? '',
      params.ipHash,
      JSON.stringify(params.metadata ?? {}),
      new Date().toISOString()
    )
    .run();
}

export async function listRecentAuditLogs(db: D1Database, limit = 50): Promise<AuditLogDto[]> {
  const res = await db
    .prepare(
      `SELECT id, action, actor, target_ref AS targetRef, metadata_json AS metadataJson, created_at AS createdAt
       FROM audit_logs ORDER BY created_at DESC LIMIT ?`
    )
    .bind(limit)
    .all<AuditLogDto>();
  return res.results;
}

export async function getOverviewMetrics(
  db: D1Database,
  pointsRequired: number
): Promise<AdminOverviewDto> {
  const stats = await db
    .prepare(
      `SELECT
        COUNT(*) AS activeCustomers,
        SUM(CASE WHEN points_balance >= ? THEN 1 ELSE 0 END) AS readyToRedeemCount,
        COALESCE(SUM(lifetime_points), 0) AS totalPointsIssued,
        COALESCE(SUM(total_redemptions), 0) AS totalRedemptions
       FROM customers WHERE status = 'active'`
    )
    .bind(pointsRequired)
    .first<{
      activeCustomers: number;
      readyToRedeemCount: number | null;
      totalPointsIssued: number;
      totalRedemptions: number;
    }>();

  const sinceIso = new Date(Date.now() - 86400_000).toISOString();
  const blocked = await db
    .prepare(
      `SELECT COUNT(*) AS cnt FROM audit_logs
       WHERE action IN ('ADMIN_LOGIN_FAILED', 'ADMIN_LOGIN_RATE_LIMITED') AND created_at >= ?`
    )
    .bind(sinceIso)
    .first<{ cnt: number }>();

  return {
    activeCustomers: Number(stats?.activeCustomers ?? 0),
    readyToRedeemCount: Number(stats?.readyToRedeemCount ?? 0),
    totalPointsIssued: Number(stats?.totalPointsIssued ?? 0),
    totalRedemptions: Number(stats?.totalRedemptions ?? 0),
    blockedLogins24h: Number(blocked?.cnt ?? 0)
  };
}

export interface IdempotencyRecord {
  status: 'PENDING' | 'RESOLVED';
  request_hash: string;
  request_path: string;
  response_status: number | null;
  response_body: string | null;
}

export async function claimIdempotencyKey(
  db: D1Database,
  params: { actorScope: string; key: string; reqPath: string; reqHash: string }
): Promise<{ claimed: true } | { claimed: false; existing: IdempotencyRecord | null }> {
  const now = new Date();
  const nowIso = now.toISOString();
  const staleIso = new Date(now.getTime() - 120_000).toISOString();
  const expiresIso = new Date(now.getTime() + 86400_000).toISOString();

  await db
    .prepare(
      `DELETE FROM idempotency_keys
       WHERE actor_scope = ? AND idem_key = ?
         AND (expires_at < ? OR (status = 'PENDING' AND locked_at < ?))`
    )
    .bind(params.actorScope, params.key, nowIso, staleIso)
    .run();

  const ins = await db
    .prepare(
      `INSERT OR IGNORE INTO idempotency_keys
       (actor_scope, idem_key, request_path, request_hash, status, locked_at, expires_at)
       VALUES (?, ?, ?, ?, 'PENDING', ?, ?)`
    )
    .bind(params.actorScope, params.key, params.reqPath, params.reqHash, nowIso, expiresIso)
    .run();

  if ((ins.meta?.changes ?? 0) === 1) {
    return { claimed: true };
  }

  const existing = await db
    .prepare(
      `SELECT status, request_hash, request_path, response_status, response_body
       FROM idempotency_keys WHERE actor_scope = ? AND idem_key = ?`
    )
    .bind(params.actorScope, params.key)
    .first<IdempotencyRecord>();
  return { claimed: false, existing };
}

export async function resolveIdempotencyKey(
  db: D1Database,
  actorScope: string,
  key: string,
  status: number,
  bodyJson: string
): Promise<void> {
  await db
    .prepare(
      `UPDATE idempotency_keys
       SET status = 'RESOLVED', response_status = ?, response_body = ?
       WHERE actor_scope = ? AND idem_key = ?`
    )
    .bind(status, bodyJson, actorScope, key)
    .run();
}

export async function releaseIdempotencyKey(
  db: D1Database,
  actorScope: string,
  key: string
): Promise<void> {
  await db
    .prepare(`DELETE FROM idempotency_keys WHERE actor_scope = ? AND idem_key = ?`)
    .bind(actorScope, key)
    .run();
}

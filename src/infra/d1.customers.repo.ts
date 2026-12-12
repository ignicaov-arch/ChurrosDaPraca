import { escapeSqlLike, generateLoyaltyCode } from '../domain/loyalty.rules';
import { formatBrPhoneInput, maskBrPhone } from '../shared/formatters';
import type { AdminCustomerDto } from '../shared/types';

export interface CustomerRow {
  id: string;
  loyalty_code: string;
  name: string;
  phone_e164: string;
  phone_hash: string;
  birth_day_month: string | null;
  points_balance: number;
  lifetime_points: number;
  total_redemptions: number;
  notes: string;
  status: 'active' | 'anonymized' | 'blocked';
  created_at: string;
  updated_at: string;
}

export function toAdminCustomerDto(row: CustomerRow): AdminCustomerDto {
  return {
    id: row.id,
    loyaltyCode: row.loyalty_code,
    name: row.name,
    phoneMasked: maskBrPhone(row.phone_e164),
    phoneFormatted: formatBrPhoneInput(row.phone_e164),
    birthDayMonth: row.birth_day_month,
    pointsBalance: row.points_balance,
    lifetimePoints: row.lifetime_points,
    totalRedemptions: row.total_redemptions,
    notes: row.notes,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export async function findCustomerByPhoneHash(
  db: D1Database,
  phoneHash: string
): Promise<CustomerRow | null> {
  return db
    .prepare(
      `SELECT id, loyalty_code, name, phone_e164, phone_hash, birth_day_month,
              points_balance, lifetime_points, total_redemptions, notes, status, created_at, updated_at
       FROM customers WHERE phone_hash = ? AND status = 'active'`
    )
    .bind(phoneHash)
    .first<CustomerRow>();
}

export async function findCustomerByCode(
  db: D1Database,
  loyaltyCode: string
): Promise<CustomerRow | null> {
  return db
    .prepare(
      `SELECT id, loyalty_code, name, phone_e164, phone_hash, birth_day_month,
              points_balance, lifetime_points, total_redemptions, notes, status, created_at, updated_at
       FROM customers WHERE loyalty_code = ? AND status = 'active'`
    )
    .bind(loyaltyCode)
    .first<CustomerRow>();
}

export async function findCustomerById(db: D1Database, id: string): Promise<CustomerRow | null> {
  return db
    .prepare(
      `SELECT id, loyalty_code, name, phone_e164, phone_hash, birth_day_month,
              points_balance, lifetime_points, total_redemptions, notes, status, created_at, updated_at
       FROM customers WHERE id = ?`
    )
    .bind(id)
    .first<CustomerRow>();
}

export async function registerCustomerAtomic(
  db: D1Database,
  params: {
    name: string;
    phoneDigits: string;
    phoneHash: string;
    birthDayMonth: string | null;
    welcomePoints: number;
    ipHash: string;
  }
): Promise<CustomerRow> {
  const now = new Date().toISOString();
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const id = crypto.randomUUID();
    const loyaltyCode = generateLoyaltyCode();
    const statements: D1PreparedStatement[] = [
      db
        .prepare(
          `INSERT INTO customers (
            id, loyalty_code, name, phone_e164, phone_hash, birth_day_month,
            points_balance, lifetime_points, total_redemptions, notes, status, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, '', 'active', ?, ?)`
        )
        .bind(
          id,
          loyaltyCode,
          params.name,
          params.phoneDigits,
          params.phoneHash,
          params.birthDayMonth,
          params.welcomePoints,
          params.welcomePoints,
          now,
          now
        ),
      db
        .prepare(
          `INSERT INTO consent_logs (id, customer_id, policy_version, ip_hash, consented_at_utc)
           VALUES (?, ?, '2026-12-v1', ?, ?)`
        )
        .bind(crypto.randomUUID(), id, params.ipHash, now)
    ];

    if (params.welcomePoints > 0) {
      statements.push(
        db
          .prepare(
            `INSERT INTO point_ledger (id, customer_id, delta_points, balance_after, purchase_cents, kind, note, actor, created_at)
             VALUES (?, ?, ?, ?, NULL, 'welcome', 'Pontos iniciais de cadastro', 'system', ?)`
          )
          .bind(crypto.randomUUID(), id, params.welcomePoints, params.welcomePoints, now)
      );
    }

    try {
      await db.batch(statements);
      const created = await findCustomerById(db, id);
      if (created) return created;
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('customers.loyalty_code')) continue;
      throw err;
    }
  }
  throw new Error('FAILED_TO_ALLOCATE_LOYALTY_CODE');
}

export async function listCustomersPaginated(
  db: D1Database,
  opts: { search: string; filter: 'all' | 'ready'; pointsRequired: number; limit: number; offset: number }
): Promise<CustomerRow[]> {
  const clean = escapeSqlLike(opts.search.trim().replace(/^#/, ''));
  const pat = `%${clean}%`;

  if (opts.filter === 'ready') {
    const res = await db
      .prepare(
        `SELECT id, loyalty_code, name, phone_e164, phone_hash, birth_day_month,
                points_balance, lifetime_points, total_redemptions, notes, status, created_at, updated_at
         FROM customers
         WHERE status = 'active' AND points_balance >= ?
           AND (loyalty_code LIKE ? ESCAPE '\\' OR name LIKE ? ESCAPE '\\' OR phone_e164 LIKE ? ESCAPE '\\')
         ORDER BY updated_at DESC LIMIT ? OFFSET ?`
      )
      .bind(opts.pointsRequired, pat, pat, pat, opts.limit, opts.offset)
      .all<CustomerRow>();
    return res.results;
  }

  const res = await db
    .prepare(
      `SELECT id, loyalty_code, name, phone_e164, phone_hash, birth_day_month,
              points_balance, lifetime_points, total_redemptions, notes, status, created_at, updated_at
       FROM customers
       WHERE status = 'active'
         AND (loyalty_code LIKE ? ESCAPE '\\' OR name LIKE ? ESCAPE '\\' OR phone_e164 LIKE ? ESCAPE '\\')
       ORDER BY updated_at DESC LIMIT ? OFFSET ?`
    )
    .bind(pat, pat, pat, opts.limit, opts.offset)
    .all<CustomerRow>();
  return res.results;
}

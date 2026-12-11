import { computeProgress } from '../../domain/loyalty.rules';
import { getCustomerHistory } from '../../infra/d1.ledger.repo';
import type { CustomerRow } from '../../infra/d1.customers.repo';
import type { WorkerEnv } from '../../infra/env';
import { maskCustomerName } from '../../shared/formatters';
import type { CustomerCardDto } from '../../shared/types';
import { loadLivePublicConfig } from '../lib/cookies';

export async function buildCustomerCardDto(
  env: WorkerEnv,
  row: CustomerRow,
  alreadyRegistered = false
): Promise<CustomerCardDto> {
  const [cfg, history] = await Promise.all([
    loadLivePublicConfig(env),
    getCustomerHistory(env.DB, row.id, 10)
  ]);
  const progress = computeProgress(row.points_balance, cfg.pointsRequired);
  return {
    loyaltyCode: row.loyalty_code,
    maskedName: maskCustomerName(row.name),
    pointsBalance: row.points_balance,
    pointsRequired: cfg.pointsRequired,
    rewardTitle: cfg.rewardTitle,
    rewardDescription: cfg.rewardDescription,
    totalRedemptions: row.total_redemptions,
    lifetimePoints: row.lifetime_points,
    progressPercent: progress.progressPercent,
    canRedeem: progress.canRedeem,
    alreadyRegistered,
    recentLedger: history.ledger,
    recentRedemptions: history.redemptions
  };
}

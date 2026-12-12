export interface PublicProgramConfig {
  brandName: string;
  subtitle: string;
  modalHeadline: string;
  modalCtaText: string;
  counterTagline: string;
  pointsRequired: number;
  rewardTitle: string;
  rewardDescription: string;
  welcomePoints: number;
  pointsPerPurchase: number;
  reaisPerPointCents: number;
  maxPointsPerTx: number;
  allowPublicRegistration: boolean;
  accentTheme: string;
  heroImageKey: string;
  logoImageKey: string;
  primaryColor: string;
  surfaceDarkColor: string;
  qrStepsText: string;
  qrPosterFooter: string;
  dpoEmail: string;
  qrPublicUrl: string;
}

export interface LedgerEntryDto {
  id: string;
  deltaPoints: number;
  balanceAfter: number;
  purchaseCents: number | null;
  kind: 'welcome' | 'earn' | 'redeem' | 'adjust';
  note: string;
  createdAt: string;
}

export interface RedemptionDto {
  id: string;
  receiptCode: string;
  pointsSpent: number;
  rewardTitleSnapshot: string;
  createdAt: string;
}

export interface CustomerCardDto {
  loyaltyCode: string;
  maskedName: string;
  pointsBalance: number;
  pointsRequired: number;
  rewardTitle: string;
  rewardDescription: string;
  totalRedemptions: number;
  lifetimePoints: number;
  progressPercent: number;
  canRedeem: boolean;
  alreadyRegistered?: boolean;
  recentLedger: LedgerEntryDto[];
  recentRedemptions: RedemptionDto[];
}

export interface AdminCustomerDto {
  id: string;
  loyaltyCode: string;
  name: string;
  phoneMasked: string;
  phoneFormatted: string;
  birthDayMonth: string | null;
  pointsBalance: number;
  lifetimePoints: number;
  totalRedemptions: number;
  notes: string;
  status: 'active' | 'anonymized' | 'blocked';
  createdAt: string;
  updatedAt: string;
}

export interface AdminCustomerDetailDto extends AdminCustomerDto {
  ledger: LedgerEntryDto[];
  redemptions: RedemptionDto[];
}

export interface AuditLogDto {
  id: string;
  action: string;
  actor: string;
  targetRef: string;
  metadataJson: string;
  createdAt: string;
}

export interface AdminOverviewDto {
  activeCustomers: number;
  readyToRedeemCount: number;
  totalPointsIssued: number;
  totalRedemptions: number;
  blockedLogins24h: number;
}

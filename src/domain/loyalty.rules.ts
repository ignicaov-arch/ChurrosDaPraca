export function computePointsFromPurchase(purchaseCents: number, reaisPerPointCents: number): number {
  if (purchaseCents <= 0 || reaisPerPointCents <= 0) return 0;
  return Math.floor(purchaseCents / reaisPerPointCents);
}

export function computeProgress(balance: number, required: number): {
  progressPercent: number;
  canRedeem: boolean;
} {
  if (required <= 0) return { progressPercent: 100, canRedeem: true };
  const clamped = Math.max(0, Math.min(100, Math.round((balance / required) * 100)));
  return {
    progressPercent: clamped,
    canRedeem: balance >= required
  };
}

export function generateLoyaltyCode(): string {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  const num = 1000 + (buf[0] % 9000);
  return String(num);
}

export function generateReceiptCode(): string {
  const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const buf = new Uint8Array(6);
  crypto.getRandomValues(buf);
  let out = 'RES-';
  for (let i = 0; i < buf.length; i += 1) {
    out += alphabet[buf[i] % alphabet.length];
  }
  return out;
}

export function escapeSqlLike(raw: string): string {
  return raw.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

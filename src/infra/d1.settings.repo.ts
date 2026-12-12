import type { PublicProgramConfig } from '../shared/types';

interface SettingsRow {
  brand_name: string;
  subtitle: string;
  modal_headline: string;
  modal_cta_text: string;
  counter_tagline: string;
  points_required: number;
  reward_title: string;
  reward_description: string;
  welcome_points: number;
  points_per_purchase: number;
  reais_per_point_cents: number;
  max_points_per_tx: number;
  allow_public_registration: number;
  accent_theme: string;
  hero_image_key: string;
  logo_image_key: string;
  primary_color: string;
  surface_dark_color: string;
  qr_steps_text: string;
  qr_poster_footer: string;
  dpo_email: string;
}

function mapSettingsRow(row: SettingsRow, publicBaseUrl: string): PublicProgramConfig {
  const base = publicBaseUrl.replace(/\/+$/, '');
  return {
    brandName: row.brand_name,
    subtitle: row.subtitle,
    modalHeadline: row.modal_headline,
    modalCtaText: row.modal_cta_text,
    counterTagline: row.counter_tagline,
    pointsRequired: row.points_required,
    rewardTitle: row.reward_title,
    rewardDescription: row.reward_description,
    welcomePoints: row.welcome_points,
    pointsPerPurchase: row.points_per_purchase,
    reaisPerPointCents: row.reais_per_point_cents,
    maxPointsPerTx: row.max_points_per_tx,
    allowPublicRegistration: row.allow_public_registration === 1,
    accentTheme: row.accent_theme,
    heroImageKey: row.hero_image_key,
    logoImageKey: row.logo_image_key || '',
    primaryColor: row.primary_color || '#B45309',
    surfaceDarkColor: row.surface_dark_color || '#24160E',
    qrStepsText: row.qr_steps_text || '1. Escaneie   2. Receba seu número   3. Acumule no balcão',
    qrPosterFooter: row.qr_poster_footer || 'Apresente seu número no balcão a cada compra.',
    dpoEmail: row.dpo_email,
    qrPublicUrl: `${base}?balcao=1`
  };
}

export async function getProgramSettings(
  db: D1Database,
  publicBaseUrl: string
): Promise<PublicProgramConfig> {
  const row = await db
    .prepare(
      `SELECT brand_name, subtitle, modal_headline, modal_cta_text, counter_tagline,
              points_required, reward_title, reward_description, welcome_points,
              points_per_purchase, reais_per_point_cents, max_points_per_tx,
              allow_public_registration, accent_theme, hero_image_key,
              logo_image_key, primary_color, surface_dark_color,
              qr_steps_text, qr_poster_footer, dpo_email
       FROM program_settings WHERE id = 1`
    )
    .first<SettingsRow>();

  if (!row) {
    throw new Error('PROGRAM_SETTINGS_NOT_INITIALIZED');
  }
  return mapSettingsRow(row, publicBaseUrl);
}

export interface UpdateProgramSettingsInput {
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
  primaryColor: string;
  surfaceDarkColor: string;
  qrStepsText: string;
  qrPosterFooter: string;
  dpoEmail: string;
}

export async function updateProgramSettings(
  db: D1Database,
  input: UpdateProgramSettingsInput,
  publicBaseUrl: string
): Promise<PublicProgramConfig> {
  const now = new Date().toISOString();
  await db
    .prepare(
      `UPDATE program_settings SET
        brand_name = ?, subtitle = ?, modal_headline = ?, modal_cta_text = ?,
        counter_tagline = ?, points_required = ?, reward_title = ?, reward_description = ?,
        welcome_points = ?, points_per_purchase = ?, reais_per_point_cents = ?,
        max_points_per_tx = ?, allow_public_registration = ?,
        primary_color = ?, surface_dark_color = ?, qr_steps_text = ?, qr_poster_footer = ?,
        dpo_email = ?, updated_at = ?
       WHERE id = 1`
    )
    .bind(
      input.brandName,
      input.subtitle,
      input.modalHeadline,
      input.modalCtaText,
      input.counterTagline,
      input.pointsRequired,
      input.rewardTitle,
      input.rewardDescription,
      input.welcomePoints,
      input.pointsPerPurchase,
      input.reaisPerPointCents,
      input.maxPointsPerTx,
      input.allowPublicRegistration ? 1 : 0,
      input.primaryColor,
      input.surfaceDarkColor,
      input.qrStepsText,
      input.qrPosterFooter,
      input.dpoEmail,
      now
    )
    .run();

  return getProgramSettings(db, publicBaseUrl);
}

export async function updateHeroImageKey(db: D1Database, heroImageKey: string): Promise<void> {
  await db
    .prepare('UPDATE program_settings SET hero_image_key = ?, updated_at = ? WHERE id = 1')
    .bind(heroImageKey, new Date().toISOString())
    .run();
}

export async function updateLogoImageKey(db: D1Database, logoImageKey: string): Promise<void> {
  await db
    .prepare('UPDATE program_settings SET logo_image_key = ?, updated_at = ? WHERE id = 1')
    .bind(logoImageKey, new Date().toISOString())
    .run();
}

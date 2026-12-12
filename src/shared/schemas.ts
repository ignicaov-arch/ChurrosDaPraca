import { z } from 'zod';
import { isValidBrBirthDate } from './formatters';

const cleanText = (min: number, max: number) =>
  z.string().trim().min(min).max(max).transform((v) => v.normalize('NFC'));

export const RegisterCustomerSchema = z
  .object({
    name: cleanText(2, 80),
    phone: z.string().trim().min(10).max(20),
    birthDayMonth: z
      .string()
      .trim()
      .refine((v) => v === '' || isValidBrBirthDate(v), {
        message: 'Informe uma data válida no formato DD/MM/AAAA.'
      })
      .optional()
      .or(z.literal('')),
    acceptedPrivacy: z.literal(true, {
      errorMap: () => ({ message: 'Aceite a Política de Privacidade para continuar.' })
    }),
    website: z.string().max(0).optional()
  })
  .strict();

export const LookupCustomerSchema = z
  .object({
    phone: z.string().trim().min(10).max(20).optional(),
    loyaltyCode: z.string().trim().regex(/^\d{4,6}$/).optional(),
    phoneLast4: z.string().trim().regex(/^\d{4}$/).optional()
  })
  .strict()
  .refine(
    (data) => Boolean(data.phone) || Boolean(data.loyaltyCode && data.phoneLast4),
    { message: 'Informe o WhatsApp ou o #Número com os 4 últimos dígitos do WhatsApp.' }
  );

export const UuidParamSchema = z.string().uuid();

export const AdminLoginSchema = z
  .object({
    token: z.string().trim().min(6).max(128)
  })
  .strict();

export const AwardPointsSchema = z
  .object({
    mode: z.enum(['points', 'purchase_value']),
    points: z.number().int().min(-50).max(200).optional(),
    purchaseCents: z.number().int().min(100).max(500000).optional(),
    note: z.string().trim().max(120).optional()
  })
  .strict()
  .refine(
    (d) =>
      (d.mode === 'points' && typeof d.points === 'number' && d.points !== 0) ||
      (d.mode === 'purchase_value' && typeof d.purchaseCents === 'number'),
    { message: 'Informe pontos válidos ou valor da compra em centavos.' }
  );

export const RedeemRewardSchema = z
  .object({
    note: z.string().trim().max(120).optional()
  })
  .strict();

export const UpdateSettingsSchema = z
  .object({
    brandName: cleanText(2, 60),
    subtitle: cleanText(2, 90),
    modalHeadline: cleanText(4, 120),
    modalCtaText: cleanText(2, 60),
    counterTagline: cleanText(4, 140),
    pointsRequired: z.number().int().min(1).max(500),
    rewardTitle: cleanText(2, 80),
    rewardDescription: cleanText(2, 180),
    welcomePoints: z.number().int().min(0).max(50),
    pointsPerPurchase: z.number().int().min(1).max(50),
    reaisPerPointCents: z.number().int().min(100).max(100000),
    maxPointsPerTx: z.number().int().min(1).max(500),
    allowPublicRegistration: z.boolean(),
    primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Cor principal inválida'),
    surfaceDarkColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Cor escura inválida'),
    qrStepsText: cleanText(4, 140),
    qrPosterFooter: cleanText(2, 140),
    dpoEmail: z.string().trim().email().max(120)
  })
  .strict();

export const CustomerSearchQuerySchema = z
  .object({
    search: z.string().trim().max(60).default(''),
    filter: z.enum(['all', 'ready']).default('all'),
    limit: z.coerce.number().int().min(1).max(50).default(25),
    offset: z.coerce.number().int().min(0).max(10000).default(0)
  })
  .strict();

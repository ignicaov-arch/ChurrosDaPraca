import { useState, type ChangeEvent, type FormEvent } from 'react';
import { adminApi, ApiError } from '../../shared/api/client';
import type { PublicProgramConfig } from '../../shared/types';
import { SettingsRulesFields, type SettingsFormState } from './SettingsRulesFields';

interface ProgramSettingsTabProps {
  config: PublicProgramConfig;
  csrfToken: string;
  onUpdated: (next: PublicProgramConfig) => void;
}

export function ProgramSettingsTab({ config, csrfToken, onUpdated }: ProgramSettingsTabProps) {
  const [form, setForm] = useState<SettingsFormState>({
    brandName: config.brandName,
    subtitle: config.subtitle,
    modalHeadline: config.modalHeadline,
    modalCtaText: config.modalCtaText,
    counterTagline: config.counterTagline,
    pointsRequired: config.pointsRequired,
    rewardTitle: config.rewardTitle,
    rewardDescription: config.rewardDescription,
    welcomePoints: config.welcomePoints,
    pointsPerPurchase: config.pointsPerPurchase,
    reaisPerPointCents: config.reaisPerPointCents,
    maxPointsPerTx: config.maxPointsPerTx,
    allowPublicRegistration: config.allowPublicRegistration,
    dpoEmail: config.dpoEmail
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const updated = await adminApi.updateSettings(form as unknown as Record<string, unknown>, csrfToken);
      onUpdated(updated);
      setMsg({ type: 'ok', text: 'Configurações atualizadas e propagadas na borda!' });
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof ApiError ? err.message : 'Erro ao salvar.' });
    } finally {
      setSaving(false);
    }
  }

  async function handleImageUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setMsg(null);
    try {
      const res = await adminApi.uploadHeroImage(file, csrfToken);
      onUpdated({ ...config, heroImageKey: res.heroImageKey });
      setMsg({ type: 'ok', text: 'Imagem de fundo atualizada no R2!' });
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof ApiError ? err.message : 'Erro no upload.' });
    } finally {
      setUploading(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="rounded-3xl bg-white p-5 border border-[#24160E]/10 space-y-5 sm:p-6">
      <SettingsRulesFields form={form} onChange={setForm} />

      <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
        <input
          type="checkbox"
          checked={form.allowPublicRegistration}
          onChange={(e) => setForm({ ...form, allowPublicRegistration: e.target.checked })}
          className="h-4 w-4 accent-[#B45309]"
        />
        <span>Permitir novos cadastros via QR Code</span>
      </label>

      <div className="rounded-2xl bg-[#FAF6F2] p-4 border border-[#24160E]/10">
        <label className="mb-1.5 block text-xs font-semibold text-[#4A3528]">
          Trocar imagem de fundo (R2 Storage · JPG, PNG ou WebP até 5 MB)
        </label>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={uploading}
          onChange={handleImageUpload}
          className="block w-full text-base text-[#5E473A] file:mr-3 file:rounded-full file:border-0 file:bg-[#24160E] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white cursor-pointer"
        />
      </div>

      {msg && (
        <p
          role="status"
          className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold ${
            msg.type === 'ok'
              ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
              : 'bg-red-50 text-red-900 border border-red-200'
          }`}
        >
          {msg.text}
        </p>
      )}

      <button
        type="submit"
        disabled={saving}
        className="min-h-[48px] rounded-full bg-[#B45309] px-8 text-sm font-semibold text-white hover:bg-[#92400E] disabled:opacity-60 cursor-pointer"
      >
        {saving ? 'Salvando...' : 'Salvar configurações'}
      </button>
    </form>
  );
}

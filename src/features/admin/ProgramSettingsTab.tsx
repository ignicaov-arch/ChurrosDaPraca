import { useState, type FormEvent } from 'react';
import { adminApi, ApiError } from '../../shared/api/client';
import { playTactileSuccess } from '../../shared/audio/appleTactileSound';
import type { PublicProgramConfig } from '../../shared/types';
import { SettingsRulesFields, type SettingsFormState } from './SettingsRulesFields';
import { SettingsVisualFields } from './SettingsVisualFields';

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
    primaryColor: config.primaryColor,
    surfaceDarkColor: config.surfaceDarkColor,
    qrStepsText: config.qrStepsText,
    qrPosterFooter: config.qrPosterFooter,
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
      playTactileSuccess();
      setMsg({ type: 'ok', text: 'Configurações atualizadas em toda a loja.' });
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof ApiError ? err.message : 'Erro ao salvar.' });
    } finally {
      setSaving(false);
    }
  }

  async function handleUploadMedia(file: File, target: 'hero' | 'logo') {
    setUploading(true);
    setMsg(null);
    try {
      const res = await adminApi.uploadMedia(file, target, csrfToken);
      onUpdated({
        ...config,
        heroImageKey: res.heroImageKey ?? config.heroImageKey,
        logoImageKey: res.logoImageKey ?? config.logoImageKey
      });
      playTactileSuccess();
      setMsg({
        type: 'ok',
        text: target === 'logo' ? 'Logo atualizada com sucesso.' : 'Imagem de fundo atualizada.'
      });
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof ApiError ? err.message : 'Erro no upload.' });
    } finally {
      setUploading(false);
    }
  }

  async function handleResetLogo() {
    setUploading(true);
    try {
      await adminApi.resetLogo(csrfToken);
      onUpdated({ ...config, logoImageKey: '' });
      playTactileSuccess();
      setMsg({ type: 'ok', text: 'Ícone padrão restaurado.' });
    } finally {
      setUploading(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="rounded-3xl bg-white p-4 border border-[#24160E]/10 space-y-5 sm:p-6">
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

      <SettingsVisualFields
        config={config}
        form={form}
        uploading={uploading}
        onChange={setForm}
        onUploadMedia={handleUploadMedia}
        onResetLogo={handleResetLogo}
      />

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
        style={{ backgroundColor: form.primaryColor }}
        className="min-h-[48px] rounded-full px-8 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60 cursor-pointer"
      >
        {saving ? 'Salvando...' : 'Salvar configurações'}
      </button>
    </form>
  );
}

import type { ChangeEvent } from 'react';
import type { PublicProgramConfig } from '../../shared/types';
import type { SettingsFormState } from './SettingsRulesFields';

interface SettingsVisualFieldsProps {
  config: PublicProgramConfig;
  form: SettingsFormState;
  uploading: boolean;
  onChange: (next: SettingsFormState) => void;
  onUploadMedia: (file: File, target: 'hero' | 'logo') => void;
  onResetLogo: () => void;
}

const PRESET_COLORS = ['#B45309', '#9A3412', '#15803D', '#1D4ED8', '#7C2D12', '#BE185D'];
const PRESET_DARKS = ['#24160E', '#1C1917', '#0F172A', '#14532D', '#3B0764', '#18181B'];

export function SettingsVisualFields({
  config,
  form,
  uploading,
  onChange,
  onUploadMedia,
  onResetLogo
}: SettingsVisualFieldsProps) {
  function handleFile(e: ChangeEvent<HTMLInputElement>, target: 'hero' | 'logo') {
    const file = e.target.files?.[0];
    if (file) onUploadMedia(file, target);
    e.target.value = '';
  }

  return (
    <div className="space-y-4 rounded-2xl bg-[#FAF6F2] p-4 border border-[#24160E]/10">
      <h2 className="text-sm font-bold text-[#1F140E]">Personalização visual e placa QR</h2>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-[#4A3528]">
            Cor principal (botões e destaques)
          </label>
          <div className="flex flex-wrap items-center gap-2">
            {PRESET_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                aria-label={`Selecionar cor ${hex}`}
                onClick={() => onChange({ ...form, primaryColor: hex })}
                style={{ backgroundColor: hex }}
                className={`h-8 w-8 rounded-full border-2 cursor-pointer ${
                  form.primaryColor.toLowerCase() === hex.toLowerCase()
                    ? 'border-[#1F140E] scale-110'
                    : 'border-white'
                }`}
              />
            ))}
            <input
              type="color"
              value={form.primaryColor}
              onChange={(e) => onChange({ ...form, primaryColor: e.target.value })}
              aria-label="Escolher cor principal"
              className="h-9 w-12 rounded-lg border border-[#24160E]/20 bg-white p-0.5 cursor-pointer"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-semibold text-[#4A3528]">
            Cor escura (cartão e moldura da placa)
          </label>
          <div className="flex flex-wrap items-center gap-2">
            {PRESET_DARKS.map((hex) => (
              <button
                key={hex}
                type="button"
                aria-label={`Selecionar cor escura ${hex}`}
                onClick={() => onChange({ ...form, surfaceDarkColor: hex })}
                style={{ backgroundColor: hex }}
                className={`h-8 w-8 rounded-full border-2 cursor-pointer ${
                  form.surfaceDarkColor.toLowerCase() === hex.toLowerCase()
                    ? 'border-[#B45309] scale-110'
                    : 'border-white'
                }`}
              />
            ))}
            <input
              type="color"
              value={form.surfaceDarkColor}
              onChange={(e) => onChange({ ...form, surfaceDarkColor: e.target.value })}
              aria-label="Escolher cor escura"
              className="h-9 w-12 rounded-lg border border-[#24160E]/20 bg-white p-0.5 cursor-pointer"
            />
          </div>
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-semibold text-[#4A3528]">
            Passos exibidos na placa do balcão
          </label>
          <input
            type="text"
            required
            value={form.qrStepsText}
            onChange={(e) => onChange({ ...form, qrStepsText: e.target.value })}
            className="min-h-[48px] w-full rounded-xl border border-[#24160E]/20 bg-white px-3 text-base"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-semibold text-[#4A3528]">
            Rodapé da placa do balcão
          </label>
          <input
            type="text"
            required
            value={form.qrPosterFooter}
            onChange={(e) => onChange({ ...form, qrPosterFooter: e.target.value })}
            className="min-h-[48px] w-full rounded-xl border border-[#24160E]/20 bg-white px-3 text-base"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2">
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-[#4A3528]">
            Logo da loja (JPG, PNG ou WebP até 5 MB)
          </label>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={uploading}
            onChange={(e) => handleFile(e, 'logo')}
            className="block w-full text-base text-[#5E473A] file:mr-3 file:rounded-full file:border-0 file:bg-[#24160E] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white cursor-pointer"
          />
          {config.logoImageKey && (
            <button
              type="button"
              disabled={uploading}
              onClick={onResetLogo}
              className="text-xs font-semibold text-[#9A4707] underline cursor-pointer"
            >
              Restaurar ícone padrão
            </button>
          )}
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-semibold text-[#4A3528]">
            Imagem de fundo (JPG, PNG ou WebP até 5 MB)
          </label>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={uploading}
            onChange={(e) => handleFile(e, 'hero')}
            className="block w-full text-base text-[#5E473A] file:mr-3 file:rounded-full file:border-0 file:bg-[#24160E] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
}

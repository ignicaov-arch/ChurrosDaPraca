export interface SettingsFormState {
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

interface SettingsRulesFieldsProps {
  form: SettingsFormState;
  onChange: (next: SettingsFormState) => void;
}

export function SettingsRulesFields({ form, onChange }: SettingsRulesFieldsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div>
        <label className="mb-1 block text-xs font-semibold text-[#4A3528]">Nome da loja</label>
        <input
          type="text"
          required
          value={form.brandName}
          onChange={(e) => onChange({ ...form, brandName: e.target.value })}
          className="min-h-[48px] w-full rounded-xl border border-[#24160E]/20 px-3 text-base"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs font-semibold text-[#4A3528]">Subtítulo</label>
        <input
          type="text"
          required
          value={form.subtitle}
          onChange={(e) => onChange({ ...form, subtitle: e.target.value })}
          className="min-h-[48px] w-full rounded-xl border border-[#24160E]/20 px-3 text-base"
        />
      </div>
      <div className="sm:col-span-2">
        <label className="mb-1 block text-xs font-semibold text-[#4A3528]">
          Título da tela de cadastro
        </label>
        <input
          type="text"
          required
          value={form.modalHeadline}
          onChange={(e) => onChange({ ...form, modalHeadline: e.target.value })}
          className="min-h-[48px] w-full rounded-xl border border-[#24160E]/20 px-3 text-base"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs font-semibold text-[#4A3528]">
          Texto do botão principal
        </label>
        <input
          type="text"
          required
          value={form.modalCtaText}
          onChange={(e) => onChange({ ...form, modalCtaText: e.target.value })}
          className="min-h-[48px] w-full rounded-xl border border-[#24160E]/20 px-3 text-base"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs font-semibold text-[#4A3528]">
          Orientação no cartão
        </label>
        <input
          type="text"
          required
          value={form.counterTagline}
          onChange={(e) => onChange({ ...form, counterTagline: e.target.value })}
          className="min-h-[48px] w-full rounded-xl border border-[#24160E]/20 px-3 text-base"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs font-semibold text-[#4A3528]">
          Prêmio do programa
        </label>
        <input
          type="text"
          required
          value={form.rewardTitle}
          onChange={(e) => onChange({ ...form, rewardTitle: e.target.value })}
          className="min-h-[48px] w-full rounded-xl border border-[#24160E]/20 px-3 text-base"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs font-semibold text-[#4A3528]">
          Descrição do prêmio
        </label>
        <input
          type="text"
          required
          value={form.rewardDescription}
          onChange={(e) => onChange({ ...form, rewardDescription: e.target.value })}
          className="min-h-[48px] w-full rounded-xl border border-[#24160E]/20 px-3 text-base"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs font-semibold text-[#4A3528]">
          Pontos necessários para resgate
        </label>
        <input
          type="number"
          min={1}
          max={500}
          value={form.pointsRequired}
          onChange={(e) => onChange({ ...form, pointsRequired: Number(e.target.value) })}
          className="min-h-[48px] w-full rounded-xl border border-[#24160E]/20 px-3 text-base"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs font-semibold text-[#4A3528]">
          Pontos iniciais no cadastro
        </label>
        <input
          type="number"
          min={0}
          max={50}
          value={form.welcomePoints}
          onChange={(e) => onChange({ ...form, welcomePoints: Number(e.target.value) })}
          className="min-h-[48px] w-full rounded-xl border border-[#24160E]/20 px-3 text-base"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs font-semibold text-[#4A3528]">
          Valor por ponto em centavos (R$ 10,00 = 1000)
        </label>
        <input
          type="number"
          min={100}
          max={100000}
          step={100}
          value={form.reaisPerPointCents}
          onChange={(e) => onChange({ ...form, reaisPerPointCents: Number(e.target.value) })}
          className="min-h-[48px] w-full rounded-xl border border-[#24160E]/20 px-3 text-base"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs font-semibold text-[#4A3528]">
          E-mail de privacidade (LGPD)
        </label>
        <input
          type="email"
          required
          value={form.dpoEmail}
          onChange={(e) => onChange({ ...form, dpoEmail: e.target.value })}
          className="min-h-[48px] w-full rounded-xl border border-[#24160E]/20 px-3 text-base"
        />
      </div>
    </div>
  );
}

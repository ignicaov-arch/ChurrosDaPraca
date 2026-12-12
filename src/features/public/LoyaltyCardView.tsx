import { useState } from 'react';
import { publicApi } from '../../shared/api/client';
import { formatDatePtBr } from '../../shared/formatters';
import { ChurrosStarIcon, CopyCheckIcon, GiftStampIcon } from '../../shared/icons/ChurrosIcons';
import type { CustomerCardDto, PublicProgramConfig } from '../../shared/types';

interface LoyaltyCardViewProps {
  card: CustomerCardDto;
  config: PublicProgramConfig;
  onResetSession: () => void;
}

export function LoyaltyCardView({ card, config, onResetSession }: LoyaltyCardViewProps) {
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const stampsCount = Math.min(card.pointsRequired, 12);
  const filledStamps = Math.min(card.pointsBalance, stampsCount);

  async function handleCopy() {
    await navigator.clipboard.writeText(`#${card.loyaltyCode}`).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleExport() {
    setBusy(true);
    try {
      const data = await publicApi.exportMe();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `fidelidade-${card.loyaltyCode}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteAccount() {
    setBusy(true);
    try {
      await publicApi.deleteMe();
      onResetSession();
    } finally {
      setBusy(false);
    }
  }

  async function handleSwitch() {
    await publicApi.logout().catch(() => {});
    onResetSession();
  }

  return (
    <section className="w-full max-w-md rounded-[32px] bg-[#FAF6F2] p-6 text-[#1F140E] shadow-2xl border border-[#E8A85A]/30">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-[#9A4707]">
            {card.alreadyRegistered ? 'Seu cartão ativo' : 'Cadastro concluído'}
          </p>
          <h1 className="text-xl font-semibold text-[#1F140E]">{card.maskedName}</h1>
        </div>
        <button
          type="button"
          onClick={handleSwitch}
          className="min-h-[40px] rounded-full border border-[#24160E]/15 px-3.5 text-xs font-semibold text-[#5E473A] hover:bg-[#EFE6DD] cursor-pointer"
        >
          Trocar conta
        </button>
      </div>

      <div className="mt-4 rounded-2xl bg-[#24160E] p-5 text-[#FAF6F2]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs text-[#E8A85A]">Número de Fidelidade</p>
            <p className="mt-0.5 text-4xl font-bold tracking-tight">#{card.loyaltyCode}</p>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-white/10 px-3.5 text-xs font-semibold text-[#FAF6F2] hover:bg-white/20 cursor-pointer"
          >
            <CopyCheckIcon size={16} />
            <span>{copied ? 'Copiado' : 'Copiar'}</span>
          </button>
        </div>
        <p className="mt-2.5 text-xs text-[#E7D8C9]">{config.counterTagline}</p>
      </div>

      <div className="mt-4 rounded-2xl bg-white p-4 border border-[#24160E]/10">
        <div className="flex items-center justify-between text-sm font-semibold">
          <span>
            {card.pointsBalance} de {card.pointsRequired} pontos
          </span>
          <span className="text-[#9A4707]">{card.progressPercent}%</span>
        </div>

        <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#EFE6DD]">
          <div
            className="h-full rounded-full bg-[#B45309] transition-all duration-300"
            style={{ width: `${card.progressPercent}%` }}
          />
        </div>

        <div className="mt-3 grid grid-cols-6 gap-2">
          {Array.from({ length: stampsCount }).map((_, idx) => {
            const active = idx < filledStamps;
            return (
              <div
                key={idx}
                className={`flex h-10 items-center justify-center rounded-xl border ${
                  active
                    ? 'border-[#B45309] bg-[#FDF2E6] text-[#B45309]'
                    : 'border-[#24160E]/10 bg-[#FAF6F2] text-[#C4B09D]'
                }`}
              >
                <ChurrosStarIcon size={18} />
              </div>
            );
          })}
        </div>

        {card.canRedeem && (
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-xs font-semibold text-emerald-900 border border-emerald-200">
            <GiftStampIcon size={18} className="text-emerald-700" />
            <span>Bônus disponível: {card.rewardTitle}. Resgate no balcão!</span>
          </div>
        )}
      </div>

      {card.recentLedger.length > 0 && (
        <div className="mt-4">
          <h2 className="mb-2 text-sm font-semibold text-[#5E473A]">
            Últimas movimentações
          </h2>
          <ul className="space-y-1.5">
            {card.recentLedger.slice(0, 4).map((entry) => (
              <li
                key={entry.id}
                className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-xs border border-[#24160E]/10"
              >
                <div>
                  <p className="font-medium text-[#1F140E]">{entry.note || 'Movimentação'}</p>
                  <p className="text-[11px] text-[#5E473A]">{formatDatePtBr(entry.createdAt)}</p>
                </div>
                <span
                  className={`font-bold ${
                    entry.deltaPoints >= 0 ? 'text-emerald-700' : 'text-[#9A4707]'
                  }`}
                >
                  {entry.deltaPoints >= 0 ? `+${entry.deltaPoints}` : entry.deltaPoints}{' '}
                  {Math.abs(entry.deltaPoints) === 1 ? 'ponto' : 'pontos'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#24160E]/10 pt-3 text-xs">
        <button
          type="button"
          disabled={busy}
          onClick={handleExport}
          className="min-h-[36px] font-semibold text-[#5E473A] underline hover:text-[#1F140E] cursor-pointer"
        >
          Baixar meus dados (JSON)
        </button>

        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="min-h-[36px] font-semibold text-red-700 underline hover:text-red-900 cursor-pointer"
          >
            Excluir cadastro (LGPD)
          </button>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={handleDeleteAccount}
            className="min-h-[36px] rounded-lg bg-red-700 px-3 font-semibold text-white cursor-pointer"
          >
            Confirmar exclusão
          </button>
        )}
      </div>
    </section>
  );
}

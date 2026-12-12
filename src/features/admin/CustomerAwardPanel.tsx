import { useState } from 'react';
import { adminApi, ApiError } from '../../shared/api/client';
import { playTactileSuccess } from '../../shared/audio/appleTactileSound';
import { formatBrlCents } from '../../shared/formatters';
import { GiftStampIcon } from '../../shared/icons/ChurrosIcons';
import type { AdminCustomerDto, PublicProgramConfig } from '../../shared/types';

interface CustomerAwardPanelProps {
  customer: AdminCustomerDto;
  config: PublicProgramConfig;
  csrfToken: string;
  onUpdated: (id: string) => Promise<void>;
}

export function CustomerAwardPanel({ customer, config, csrfToken, onUpdated }: CustomerAwardPanelProps) {
  const [mode, setMode] = useState<'points' | 'purchase_value'>('points');
  const [purchaseReais, setPurchaseReais] = useState('');
  const [customPoints, setCustomPoints] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  async function handleAward(points?: number) {
    setBusy(true);
    setFeedback(null);
    try {
      const payload =
        typeof points === 'number'
          ? { mode: 'points', points, note: note.trim() || undefined }
          : mode === 'purchase_value'
            ? {
                mode: 'purchase_value',
                purchaseCents: Math.round(Number.parseFloat(purchaseReais.replace(',', '.')) * 100),
                note: note.trim() || undefined
              }
            : {
                mode: 'points',
                points: Number.parseInt(customPoints, 10),
                note: note.trim() || undefined
              };

      const res = await adminApi.awardPoints(customer.id, payload, csrfToken);
      await onUpdated(customer.id);
      playTactileSuccess();
      setCustomPoints('');
      setPurchaseReais('');
      setNote('');
      setFeedback({ type: 'ok', text: `Saldo atualizado: ${res.pointsBalance} pontos.` });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof ApiError ? err.message : 'Erro ao pontuar.' });
    } finally {
      setBusy(false);
    }
  }

  async function handleRedeem() {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await adminApi.redeemReward(customer.id, note.trim(), csrfToken);
      await onUpdated(customer.id);
      playTactileSuccess();
      setNote('');
      setFeedback({ type: 'ok', text: `Bônus resgatado! Recibo: ${res.receiptCode}` });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof ApiError ? err.message : 'Erro ao resgatar.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div style={{ backgroundColor: config.surfaceDarkColor }} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 text-[#FAF6F2]">
        <div className="min-w-0">
          <p className="text-xs text-[#E8A85A]">Cartão #{customer.loyaltyCode}</p>
          <h2 className="text-xl font-bold">{customer.name}</h2>
          <p className="text-xs text-[#E7D8C9]">{customer.phoneFormatted || customer.phoneMasked}</p>
          <p className="text-xs text-[#E7D8C9]">Aniversário: {customer.birthDayMonth || 'Não informado'}</p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-[#E8A85A]">{customer.pointsBalance} / {config.pointsRequired}</p>
          <p className="text-xs text-[#E7D8C9]">Resgates: {customer.totalRedemptions}</p>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-medium text-[#5E473A]">
          Um clique e a quantidade de pontos já está atualizada.
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[1, 2, 3, 5].map((pts) => (
            <button
              key={pts}
              type="button"
              disabled={busy}
              onClick={() => handleAward(pts)}
              style={{ backgroundColor: config.primaryColor }}
              className="min-h-[48px] rounded-xl text-sm font-bold text-white hover:opacity-95 disabled:opacity-60 cursor-pointer"
            >
              +{pts} {pts === 1 ? 'ponto' : 'pontos'}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-[#FAF6F2] p-4 border border-[#24160E]/10 space-y-3">
        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setMode('points')}
            className={`min-h-[38px] flex-1 rounded-xl px-3 cursor-pointer ${
              mode === 'points' ? 'bg-[#24160E] text-white' : 'bg-white text-[#5E473A]'
            }`}
          >
            Pontos personalizados
          </button>
          <button
            type="button"
            onClick={() => setMode('purchase_value')}
            className={`min-h-[38px] flex-1 rounded-xl px-3 cursor-pointer ${
              mode === 'purchase_value' ? 'bg-[#24160E] text-white' : 'bg-white text-[#5E473A]'
            }`}
          >
            Por valor ({formatBrlCents(config.reaisPerPointCents)} = 1 ponto)
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {mode === 'points' ? (
            <input
              type="number"
              value={customPoints}
              onChange={(e) => setCustomPoints(e.target.value)}
              placeholder="Quantidade (ex.: 4 ou -1)"
              className="min-h-[48px] rounded-xl border border-[#24160E]/20 bg-white px-3 text-base"
            />
          ) : (
            <input
              type="text"
              inputMode="decimal"
              value={purchaseReais}
              onChange={(e) => setPurchaseReais(e.target.value)}
              placeholder="Valor em reais (ex.: 35,00)"
              className="min-h-[48px] rounded-xl border border-[#24160E]/20 bg-white px-3 text-base"
            />
          )}
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Observação opcional"
            className="min-h-[48px] rounded-xl border border-[#24160E]/20 bg-white px-3 text-base"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => handleAward()}
            className="min-h-[48px] rounded-xl bg-[#24160E] px-4 text-sm font-semibold text-white hover:bg-[#3A2215] disabled:opacity-60 cursor-pointer"
          >
            Lançar
          </button>
        </div>
      </div>

      <button
        type="button"
        disabled={busy || customer.pointsBalance < config.pointsRequired}
        onClick={handleRedeem}
        className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-emerald-700 px-6 text-sm font-semibold text-white hover:bg-emerald-800 disabled:bg-stone-300 disabled:text-stone-600 cursor-pointer"
      >
        <GiftStampIcon size={18} />
        <span>
          {customer.pointsBalance >= config.pointsRequired
            ? `Resgatar ${config.rewardTitle} (${config.pointsRequired} pontos)`
            : `Faltam ${config.pointsRequired - customer.pointsBalance} pontos para o resgate`}
        </span>
      </button>

      {feedback && (
        <p role="status" className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold ${feedback.type === 'ok' ? 'bg-emerald-50 text-emerald-900 border border-emerald-200' : 'bg-red-50 text-red-900 border border-red-200'}`}>
          {feedback.text}
        </p>
      )}
    </div>
  );
}

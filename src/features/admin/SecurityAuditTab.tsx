import { useEffect, useState } from 'react';
import { adminApi } from '../../shared/api/client';
import { formatDatePtBr } from '../../shared/formatters';
import type { AdminOverviewDto, AuditLogDto } from '../../shared/types';

interface SecurityAuditTabProps {
  csrfToken: string;
  onRevoked: () => void;
}

const ACTION_LABELS: Record<string, string> = {
  ADMIN_LOGIN_SUCCESS: 'Acesso administrativo autorizado',
  ADMIN_LOGIN_FAILED: 'Tentativa de acesso com token inválido',
  ADMIN_LOGIN_RATE_LIMITED: 'Bloqueio temporário por excesso de tentativas',
  ADMIN_LOGOUT: 'Saída do painel administrativo',
  ADMIN_SESSIONS_REVOKED_ALL: 'Encerramento global de sessões administrativas',
  ADMIN_POINTS_UPDATED: 'Lançamento de pontos no balcão',
  ADMIN_REWARD_REDEEMED: 'Resgate de prêmio confirmado',
  ADMIN_SETTINGS_UPDATED: 'Atualização nas regras do programa',
  ADMIN_HERO_IMAGE_UPDATED: 'Atualização da imagem de fundo',
  LGPD_CUSTOMER_ANONYMIZED: 'Exclusão de cadastro solicitada pelo titular'
};

export function SecurityAuditTab({ csrfToken, onRevoked }: SecurityAuditTabProps) {
  const [overview, setOverview] = useState<AdminOverviewDto | null>(null);
  const [logs, setLogs] = useState<AuditLogDto[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([adminApi.getOverview(), adminApi.getAuditLogs()])
      .then(([ov, lg]) => {
        setOverview(ov);
        setLogs(lg.logs);
      })
      .catch(() => {});
  }, []);

  async function handleRevokeAll() {
    setBusy(true);
    try {
      await adminApi.revokeAll(csrfToken);
      onRevoked();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {overview && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl bg-white p-4 border border-[#24160E]/10">
            <p className="text-xs text-[#5E473A]">Clientes ativos</p>
            <p className="mt-1 text-2xl font-bold">{overview.activeCustomers}</p>
          </div>
          <div className="rounded-2xl bg-white p-4 border border-[#24160E]/10">
            <p className="text-xs text-[#5E473A]">Prontos para resgate</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">{overview.readyToRedeemCount}</p>
          </div>
          <div className="rounded-2xl bg-white p-4 border border-[#24160E]/10">
            <p className="text-xs text-[#5E473A]">Pontos emitidos</p>
            <p className="mt-1 text-2xl font-bold">{overview.totalPointsIssued}</p>
          </div>
          <div className="rounded-2xl bg-white p-4 border border-[#24160E]/10">
            <p className="text-xs text-[#5E473A]">Bloqueios nas últimas 24h</p>
            <p className="mt-1 text-2xl font-bold text-[#9A4707]">{overview.blockedLogins24h}</p>
          </div>
        </div>
      )}

      <div className="rounded-3xl bg-white p-5 border border-[#24160E]/10 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold">Auditoria e sessões</h2>
            <p className="text-xs text-[#5E473A]">
              Registro contínuo de acessos e alterações realizadas no painel.
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={handleRevokeAll}
            className="min-h-[44px] rounded-full bg-red-700 px-5 text-xs font-semibold text-white hover:bg-red-800 cursor-pointer"
          >
            Encerrar todas as sessões
          </button>
        </div>

        <ul className="ui-scroll-area max-h-[320px] space-y-1.5 pr-1 text-xs">
          {logs.map((log) => (
            <li
              key={log.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FAF6F2] px-3 py-2 border border-[#24160E]/5"
            >
              <div>
                <span className="font-semibold text-[#1F140E]">
                  {ACTION_LABELS[log.action] || log.action}
                </span>
                {log.targetRef && <span className="ml-2 text-[#5E473A]">({log.targetRef})</span>}
              </div>
              <span className="text-[#5E473A]">{formatDatePtBr(log.createdAt)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

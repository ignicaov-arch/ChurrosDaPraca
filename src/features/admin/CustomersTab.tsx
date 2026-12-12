import { useEffect, useState } from 'react';
import { adminApi } from '../../shared/api/client';
import { formatDatePtBr } from '../../shared/formatters';
import type { AdminCustomerDetailDto, AdminCustomerDto } from '../../shared/types';

export function CustomersTab() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'ready'>('all');
  const [customers, setCustomers] = useState<AdminCustomerDto[]>([]);
  const [pointsRequired, setPointsRequired] = useState(10);
  const [detail, setDetail] = useState<AdminCustomerDetailDto | null>(null);

  useEffect(() => {
    let active = true;
    adminApi
      .getCustomers(search, filter)
      .then((res) => {
        if (active) {
          setCustomers(res.customers);
          setPointsRequired(res.pointsRequired);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [search, filter]);

  async function openDetail(id: string) {
    const res = await adminApi.getCustomerDetail(id).catch(() => null);
    if (res) setDetail(res);
  }

  return (
    <div className="min-w-0 rounded-3xl bg-white p-4 border border-[#24160E]/10 space-y-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por número, nome ou celular"
          className="min-h-[48px] w-full rounded-xl border border-[#24160E]/20 bg-[#FAF6F2] px-3.5 text-base sm:flex-1"
        />
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as 'all' | 'ready')}
          className="ui-select w-full sm:w-56"
          aria-label="Filtrar clientes"
        >
          <option value="all">Todos os clientes</option>
          <option value="ready">Prontos para resgate</option>
        </select>
      </div>

      <div className="space-y-2 md:hidden">
        {customers.map((c) => (
          <div key={c.id} className="rounded-2xl bg-[#FAF6F2] p-3.5 border border-[#24160E]/10 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-bold text-[#1F140E]">
                <span className="text-[#9A4707]">#{c.loyaltyCode}</span> {c.name}
              </p>
              <span className="text-xs font-semibold">
                {c.pointsBalance}/{pointsRequired} pontos
              </span>
            </div>
            <p className="text-xs text-[#5E473A]">Celular: {c.phoneFormatted || c.phoneMasked}</p>
            <div className="flex items-center justify-between gap-2 text-xs text-[#5E473A]">
              <span>Aniversário: {c.birthDayMonth || 'Não informado'}</span>
              <button
                type="button"
                onClick={() => openDetail(c.id)}
                className="min-h-[36px] rounded-lg bg-[#EFE6DD] px-3 font-semibold text-[#1F140E] cursor-pointer"
              >
                Ver extrato
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[#24160E]/10 text-xs font-semibold text-[#5E473A]">
              <th className="py-2.5 pr-3">Código</th>
              <th className="py-2.5 pr-3">Cliente</th>
              <th className="py-2.5 pr-3">Celular</th>
              <th className="py-2.5 pr-3">Aniversário</th>
              <th className="py-2.5 pr-3">Saldo</th>
              <th className="py-2.5 pr-3">Resgates</th>
              <th className="py-2.5 text-right">Histórico</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.id} className="border-b border-[#24160E]/5">
                <td className="py-2.5 pr-3 font-bold text-[#9A4707]">#{c.loyaltyCode}</td>
                <td className="py-2.5 pr-3 font-medium">{c.name}</td>
                <td className="py-2.5 pr-3 text-[#5E473A]">{c.phoneFormatted || c.phoneMasked}</td>
                <td className="py-2.5 pr-3 text-[#5E473A]">{c.birthDayMonth || 'Não informado'}</td>
                <td className="py-2.5 pr-3 font-semibold">
                  {c.pointsBalance}/{pointsRequired}
                </td>
                <td className="py-2.5 pr-3">{c.totalRedemptions}</td>
                <td className="py-2.5 text-right">
                  <button
                    type="button"
                    onClick={() => openDetail(c.id)}
                    className="min-h-[36px] rounded-lg bg-[#EFE6DD] px-3 text-xs font-semibold text-[#1F140E] hover:bg-[#E2D3C3] cursor-pointer"
                  >
                    Ver extrato
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {customers.length === 0 && (
        <p className="py-6 text-center text-xs text-[#5E473A]">Nenhum cliente encontrado.</p>
      )}

      {detail && (
        <div className="rounded-2xl bg-[#FAF6F2] p-4 border border-[#24160E]/15">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-bold">
              Extrato de {detail.name} (#{detail.loyaltyCode})
            </h3>
            <button
              type="button"
              onClick={() => setDetail(null)}
              className="text-xs font-semibold underline cursor-pointer"
            >
              Fechar
            </button>
          </div>
          <ul className="space-y-1 text-xs">
            {detail.ledger.slice(0, 8).map((l) => (
              <li key={l.id} className="flex justify-between border-b border-[#24160E]/5 py-1">
                <span>
                  {l.note} ({formatDatePtBr(l.createdAt)})
                </span>
                <span className="font-bold">
                  {l.deltaPoints >= 0 ? `+${l.deltaPoints}` : l.deltaPoints}{' '}
                  {Math.abs(l.deltaPoints) === 1 ? 'ponto' : 'pontos'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

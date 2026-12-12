import { useEffect, useState } from 'react';
import { adminApi } from '../../shared/api/client';
import { formatDatePtBr } from '../../shared/formatters';
import { DownloadIcon } from '../../shared/icons/ChurrosIcons';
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
    <div className="rounded-3xl bg-white p-5 border border-[#24160E]/10 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrar por número ou nome"
            className="min-h-[44px] rounded-xl border border-[#24160E]/20 bg-[#FAF6F2] px-3.5 text-base"
          />
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as 'all' | 'ready')}
            className="ui-select max-w-[220px]"
            aria-label="Filtrar clientes"
          >
            <option value="all">Todos os clientes</option>
            <option value="ready">Prontos para resgate</option>
          </select>
        </div>

        <a
          href="/cupom/api/admin/customers/export.csv"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#24160E] px-4 text-xs font-semibold text-white hover:bg-[#3A2215] cursor-pointer"
        >
          <DownloadIcon size={16} />
          <span>Exportar CSV</span>
        </a>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[#24160E]/10 text-xs font-semibold text-[#5E473A]">
              <th className="py-2.5 pr-3">Código</th>
              <th className="py-2.5 pr-3">Cliente</th>
              <th className="py-2.5 pr-3">WhatsApp</th>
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
                <td className="py-2.5 pr-3 text-[#5E473A]">{c.phoneMasked}</td>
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

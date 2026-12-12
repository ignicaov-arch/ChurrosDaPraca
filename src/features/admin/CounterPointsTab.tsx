import { useEffect, useState } from 'react';
import { adminApi } from '../../shared/api/client';
import { SearchUserIcon } from '../../shared/icons/ChurrosIcons';
import type { AdminCustomerDto, PublicProgramConfig } from '../../shared/types';
import { CustomerAwardPanel } from './CustomerAwardPanel';

interface CounterPointsTabProps {
  config: PublicProgramConfig;
  csrfToken: string;
}

export function CounterPointsTab({ config, csrfToken }: CounterPointsTabProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<AdminCustomerDto[]>([]);
  const [selected, setSelected] = useState<AdminCustomerDto | null>(null);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      adminApi
        .getCustomers(query, 'all')
        .then((res) => {
          if (active) setResults(res.customers);
        })
        .catch(() => {});
    }, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  async function refreshSelected(id: string) {
    const detail = await adminApi.getCustomerDetail(id);
    setSelected(detail);
    setResults((prev) => prev.map((c) => (c.id === id ? detail : c)));
  }

  return (
    <div className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-12">
      <div className="min-w-0 rounded-3xl bg-white p-4 border border-[#24160E]/10 sm:p-5 lg:col-span-5">
        <label htmlFor="counter-search" className="mb-2 block text-sm font-semibold text-[#5E473A]">
          Buscar cliente no balcão
        </label>
        <div className="relative mb-4">
          <SearchUserIcon size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5E473A]" />
          <input
            id="counter-search"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Digite o número, nome ou WhatsApp"
            className="min-h-[48px] w-full rounded-xl border border-[#24160E]/20 bg-[#FAF6F2] pl-10 pr-3.5 text-base text-[#1F140E]"
          />
        </div>

        <ul className="ui-scroll-area max-h-[360px] space-y-2 pr-1">
          {results.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => setSelected(c)}
                className={`flex w-full items-center justify-between gap-2 rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                  selected?.id === c.id
                    ? 'border-[#B45309] bg-[#FDF2E6]'
                    : 'border-[#24160E]/10 bg-[#FAF6F2] hover:bg-[#EFE6DD]'
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#1F140E]">
                    #{c.loyaltyCode} {c.name}
                  </p>
                  <p className="text-xs text-[#5E473A]">{c.phoneFormatted || c.phoneMasked}</p>
                  <p className="text-[11px] text-[#7A6152]">
                    Aniversário: {c.birthDayMonth || 'Não informado'}
                  </p>
                </div>
                <span
                  style={{ backgroundColor: config.surfaceDarkColor }}
                  className="shrink-0 rounded-full px-2.5 py-1 text-xs font-bold text-[#E8A85A]"
                >
                  {c.pointsBalance}/{config.pointsRequired}
                </span>
              </button>
            </li>
          ))}
          {results.length === 0 && (
            <li className="py-8 text-center text-xs text-[#5E473A]">
              Nenhum cliente encontrado com essa busca.
            </li>
          )}
        </ul>
      </div>

      <div className="min-w-0 rounded-3xl bg-white p-4 border border-[#24160E]/10 sm:p-5 lg:col-span-7">
        {!selected ? (
          <div className="flex h-full min-h-[260px] items-center justify-center text-center text-sm text-[#5E473A]">
            Selecione um cliente na lista ao lado para pontuar ou resgatar.
          </div>
        ) : (
          <CustomerAwardPanel
            key={selected.id}
            customer={selected}
            config={config}
            csrfToken={csrfToken}
            onUpdated={refreshSelected}
          />
        )}
      </div>
    </div>
  );
}

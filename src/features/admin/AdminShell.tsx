import { useEffect, useState } from 'react';
import { adminApi } from '../../shared/api/client';
import { BrandMark } from '../../shared/BrandMark';
import { QrCounterIcon } from '../../shared/icons/ChurrosIcons';
import type { PublicProgramConfig } from '../../shared/types';
import { AdminLoginGate } from './AdminLoginGate';
import { CounterPointsTab } from './CounterPointsTab';
import { CustomersTab } from './CustomersTab';
import { ProgramSettingsTab } from './ProgramSettingsTab';
import { QrCounterTab } from './QrCounterTab';
import { SecurityAuditTab } from './SecurityAuditTab';

interface AdminShellProps {
  config: PublicProgramConfig;
  onConfigUpdated: (next: PublicProgramConfig) => void;
  onNavigate: (path: string) => void;
}

type AdminTab = 'counter' | 'customers' | 'settings' | 'qrcode' | 'security';

export default function AdminShell({ config, onConfigUpdated, onNavigate }: AdminShellProps) {
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);
  const [tab, setTab] = useState<AdminTab>('counter');

  useEffect(() => {
    let active = true;
    adminApi
      .me()
      .then((res) => {
        if (active) setCsrfToken(res.csrfToken);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleLogout() {
    if (csrfToken) await adminApi.logout(csrfToken).catch(() => {});
    setCsrfToken(null);
  }

  if (checking) {
    return (
      <div className="rounded-3xl bg-[#FAF6F2] p-8 text-sm font-medium text-[#5E473A]">
        Verificando sessão administrativa...
      </div>
    );
  }

  if (!csrfToken) {
    return <AdminLoginGate onAuthenticated={setCsrfToken} onNavigate={onNavigate} />;
  }

  const tabs: Array<{ id: AdminTab; label: string }> = [
    { id: 'counter', label: 'Balcão' },
    { id: 'customers', label: 'Clientes' },
    { id: 'settings', label: 'Regras e visual' },
    { id: 'qrcode', label: 'Placa QR Code' },
    { id: 'security', label: 'Segurança' }
  ];

  return (
    <div className="w-full min-w-0 max-w-6xl rounded-[28px] sm:rounded-[36px] bg-[#FAF6F2] p-4 text-[#1F140E] shadow-2xl border border-[#E8A85A]/30 sm:p-6">
      <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#24160E]/10 pb-4">
        <div className="flex min-w-0 items-center gap-3">
          <div
            style={{ backgroundColor: config.surfaceDarkColor }}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#E8A85A] overflow-hidden"
          >
            <BrandMark config={config} size={20} />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-bold text-[#1F140E] sm:text-lg">Painel Administrativo</h1>
            <p className="truncate text-xs text-[#5E473A]">
              {config.brandName} ({config.pointsRequired} pontos valem {config.rewardTitle})
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('qrcode')}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#EFE6DD] px-3.5 text-xs font-semibold text-[#1F140E] cursor-pointer"
          >
            <QrCounterIcon size={16} />
            <span>QR Balcão</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            style={{ backgroundColor: config.surfaceDarkColor }}
            className="min-h-[40px] rounded-full px-4 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
          >
            Sair
          </button>
        </div>
      </div>

      <nav className="no-print mb-5 flex flex-wrap gap-2">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            style={tab === item.id ? { backgroundColor: config.primaryColor } : undefined}
            className={`min-h-[42px] rounded-full px-4 text-xs font-semibold transition-colors cursor-pointer sm:text-sm ${
              tab === item.id
                ? 'text-white'
                : 'bg-white text-[#5E473A] border border-[#24160E]/10 hover:bg-[#EFE6DD]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {tab === 'counter' && <CounterPointsTab config={config} csrfToken={csrfToken} />}
      {tab === 'customers' && <CustomersTab />}
      {tab === 'settings' && (
        <ProgramSettingsTab config={config} csrfToken={csrfToken} onUpdated={onConfigUpdated} />
      )}
      {tab === 'qrcode' && <QrCounterTab config={config} />}
      {tab === 'security' && (
        <SecurityAuditTab csrfToken={csrfToken} onRevoked={() => setCsrfToken(null)} />
      )}
    </div>
  );
}

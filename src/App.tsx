import { lazy, Suspense, useEffect, useState } from 'react';
import { HeroBackdrop } from './features/public/HeroBackdrop';
import { PrivacyPage } from './features/public/PrivacyPage';
import { PublicLoyaltyPage } from './features/public/PublicLoyaltyPage';
import { publicApi } from './shared/api/client';
import type { PublicProgramConfig } from './shared/types';

const AdminShell = lazy(() => import('./features/admin/AdminShell'));

const DEFAULT_CONFIG: PublicProgramConfig = {
  brandName: 'Churros da Praça',
  subtitle: 'Clube de Fidelidade Artesanal',
  modalHeadline: 'Ganhe seu número de fidelidade na hora',
  modalCtaText: 'Gerar meu #Número agora',
  counterTagline: 'Informe seu #Número no balcão a cada pedido.',
  pointsRequired: 10,
  rewardTitle: '1 Churros Gourmet Grátis',
  rewardDescription: 'Válido para qualquer sabor tradicional ou especial no balcão.',
  welcomePoints: 1,
  pointsPerPurchase: 1,
  reaisPerPointCents: 1000,
  maxPointsPerTx: 50,
  allowPublicRegistration: true,
  accentTheme: 'burnt-amber',
  heroImageKey: 'defaults/churros-hero.webp',
  dpoEmail: 'privacidade@churrosdapraca.com.br',
  qrPublicUrl: 'https://cupom-fidelidade.ignicaov.workers.dev/?balcao=1'
};

export function App() {
  const [path, setPath] = useState(() => window.location.pathname);
  const [config, setConfig] = useState<PublicProgramConfig>(DEFAULT_CONFIG);

  useEffect(() => {
    const onPop = () => setPath(window.location.pathname);
    window.addEventListener('popstate', onPop);
    publicApi.getConfig().then(setConfig).catch(() => {});
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  function navigate(nextPath: string) {
    if (nextPath !== path) {
      window.history.pushState(null, '', nextPath);
      setPath(nextPath);
    }
  }

  return (
    <HeroBackdrop config={config} onNavigate={navigate}>
      {path === '/admin' ? (
        <Suspense
          fallback={
            <div className="rounded-3xl bg-[#FAF6F2] p-8 text-sm font-medium text-[#5E473A]">
              Carregando painel administrativo...
            </div>
          }
        >
          <AdminShell config={config} onConfigUpdated={setConfig} onNavigate={navigate} />
        </Suspense>
      ) : path === '/privacidade' ? (
        <PrivacyPage config={config} onNavigate={navigate} />
      ) : (
        <PublicLoyaltyPage config={config} onNavigate={navigate} />
      )}
    </HeroBackdrop>
  );
}

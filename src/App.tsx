import { lazy, Suspense, useEffect, useState } from 'react';
import { HeroBackdrop } from './features/public/HeroBackdrop';
import { PrivacyPage } from './features/public/PrivacyPage';
import { PublicLoyaltyPage } from './features/public/PublicLoyaltyPage';
import { publicApi } from './shared/api/client';
import type { PublicProgramConfig } from './shared/types';

const AdminShell = lazy(() => import('./features/admin/AdminShell'));

const DEFAULT_CONFIG: PublicProgramConfig = {
  brandName: 'Churros da Praça',
  subtitle: 'Clube de Fidelidade',
  modalHeadline: 'Receba seu número de fidelidade na hora',
  modalCtaText: 'Gerar meu número agora',
  counterTagline: 'Informe seu número no balcão a cada pedido.',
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
  logoImageKey: '',
  primaryColor: '#B45309',
  surfaceDarkColor: '#24160E',
  qrStepsText: '1. Escaneie   2. Receba seu número   3. Acumule no balcão',
  qrPosterFooter: 'Apresente seu número no balcão a cada compra.',
  dpoEmail: 'privacidade@churrosdapraca.com.br',
  qrPublicUrl: 'https://igshub.com.br/cupom?balcao=1'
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

  const isAdmin = path === '/adminchurros' || path === '/adminchurros/' || path === '/admin';
  const isPrivacy = path === '/cupom/privacidade' || path === '/privacidade';

  return (
    <HeroBackdrop config={config} isAdmin={isAdmin} onNavigate={navigate}>
      {isAdmin ? (
        <Suspense
          fallback={
            <div className="rounded-3xl bg-[#FAF6F2] p-8 text-sm font-medium text-[#5E473A]">
              Carregando painel administrativo...
            </div>
          }
        >
          <AdminShell config={config} onConfigUpdated={setConfig} onNavigate={navigate} />
        </Suspense>
      ) : isPrivacy ? (
        <PrivacyPage config={config} onNavigate={navigate} />
      ) : (
        <PublicLoyaltyPage config={config} onNavigate={navigate} />
      )}
    </HeroBackdrop>
  );
}

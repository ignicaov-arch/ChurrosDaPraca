import { useEffect, useState } from 'react';
import { publicApi } from '../../shared/api/client';
import type { CustomerCardDto, PublicProgramConfig } from '../../shared/types';
import { LoyaltyCardView } from './LoyaltyCardView';
import { RegisterModal } from './RegisterModal';

interface PublicLoyaltyPageProps {
  config: PublicProgramConfig;
  onNavigate: (path: string) => void;
}

export function PublicLoyaltyPage({ config, onNavigate }: PublicLoyaltyPageProps) {
  const [card, setCard] = useState<CustomerCardDto | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    let active = true;
    publicApi
      .getMe()
      .then((res) => {
        if (active) setCard(res);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCheckingSession(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (checkingSession) {
    return (
      <div className="w-full max-w-md rounded-[32px] bg-[#FAF6F2] p-8 text-center text-[#1F140E] shadow-2xl">
        <p className="text-sm font-medium text-[#5E473A]">Carregando seu cartão de fidelidade...</p>
      </div>
    );
  }

  if (card) {
    return (
      <LoyaltyCardView card={card} config={config} onResetSession={() => setCard(null)} />
    );
  }

  return <RegisterModal config={config} onSuccess={setCard} onNavigate={onNavigate} />;
}

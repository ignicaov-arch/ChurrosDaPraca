import { useState, type FormEvent } from 'react';
import { publicApi, ApiError } from '../../shared/api/client';
import { ChurrosStarIcon, GiftStampIcon } from '../../shared/icons/ChurrosIcons';
import type { CustomerCardDto, PublicProgramConfig } from '../../shared/types';
import { LookupFormFields } from './LookupFormFields';
import { RegisterFormFields } from './RegisterFormFields';

interface RegisterModalProps {
  config: PublicProgramConfig;
  onSuccess: (card: CustomerCardDto) => void;
  onNavigate: (path: string) => void;
}

export function RegisterModal({ config, onSuccess, onNavigate }: RegisterModalProps) {
  const [tab, setTab] = useState<'register' | 'lookup'>('register');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [birthDayMonth, setBirthDayMonth] = useState('');
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [lookupMode, setLookupMode] = useState<'phone' | 'code'>('phone');
  const [loyaltyCode, setLoyaltyCode] = useState('');
  const [phoneLast4, setPhoneLast4] = useState('');
  const [website, setWebsite] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleLoyaltySubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (tab === 'register') {
        const card = await publicApi.register({
          name,
          phone,
          birthDayMonth: birthDayMonth.trim(),
          acceptedPrivacy,
          website
        });
        onSuccess(card);
      } else {
        const payload =
          lookupMode === 'phone' ? { phone } : { loyaltyCode: loyaltyCode.trim(), phoneLast4 };
        const card = await publicApi.lookup(payload);
        onSuccess(card);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Não foi possível concluir agora.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="w-full max-w-md rounded-[32px] bg-[#FAF6F2] p-6 text-[#1F140E] shadow-2xl border border-[#E8A85A]/30">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-[#9A4707]">
            {config.subtitle}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#1F140E] text-balance">
            {config.modalHeadline}
          </h1>
        </div>
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#24160E] text-[#E8A85A]">
          <GiftStampIcon size={22} />
        </div>
      </div>

      <div className="mb-5 rounded-xl bg-[#EFE6DD] p-3.5 border border-[#24160E]/10">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#1F140E]">
          <ChurrosStarIcon size={18} className="text-[#B45309]" />
          <span>
            {config.pointsRequired} pontos = {config.rewardTitle}
          </span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-[#5E473A]">
          {config.welcomePoints > 0
            ? `Ganhe ${config.welcomePoints} ponto${config.welcomePoints > 1 ? 's' : ''} inicial${config.welcomePoints > 1 ? 'is' : ''} ao criar seu cadastro.`
            : config.rewardDescription}
        </p>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-2xl bg-[#E9DDD0] p-1">
        <button
          type="button"
          onClick={() => {
            setTab('register');
            setError('');
          }}
          className={`min-h-[44px] rounded-xl px-3 text-sm font-semibold transition-colors cursor-pointer ${
            tab === 'register' ? 'bg-[#24160E] text-[#FAF6F2]' : 'text-[#5E473A] hover:text-[#1F140E]'
          }`}
        >
          Quero meu número
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('lookup');
            setError('');
          }}
          className={`min-h-[44px] rounded-xl px-3 text-sm font-semibold transition-colors cursor-pointer ${
            tab === 'lookup' ? 'bg-[#24160E] text-[#FAF6F2]' : 'text-[#5E473A] hover:text-[#1F140E]'
          }`}
        >
          Já tenho cadastro
        </button>
      </div>

      <form onSubmit={handleLoyaltySubmit} className="space-y-3.5">
        {tab === 'register' ? (
          <RegisterFormFields
            name={name}
            phone={phone}
            birthDayMonth={birthDayMonth}
            acceptedPrivacy={acceptedPrivacy}
            website={website}
            onNameChange={setName}
            onPhoneChange={setPhone}
            onBirthChange={setBirthDayMonth}
            onPrivacyChange={setAcceptedPrivacy}
            onWebsiteChange={setWebsite}
            onNavigate={onNavigate}
          />
        ) : (
          <LookupFormFields
            lookupMode={lookupMode}
            phone={phone}
            loyaltyCode={loyaltyCode}
            phoneLast4={phoneLast4}
            onModeChange={setLookupMode}
            onPhoneChange={setPhone}
            onCodeChange={setLoyaltyCode}
            onLast4Change={setPhoneLast4}
          />
        )}

        {error && (
          <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800 border border-red-200">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="min-h-[48px] w-full rounded-full bg-[#B45309] px-6 py-3 text-base font-semibold text-white hover:bg-[#92400E] disabled:opacity-60 transition-colors cursor-pointer"
        >
          {loading
            ? 'Processando...'
            : tab === 'register'
              ? config.modalCtaText
              : 'Ver meus pontos'}
        </button>
      </form>
    </section>
  );
}

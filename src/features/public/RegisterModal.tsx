import { useState, type FormEvent } from 'react';
import { publicApi, ApiError } from '../../shared/api/client';
import { playTactileSuccess } from '../../shared/audio/appleTactileSound';
import { BrandMark } from '../../shared/BrandMark';
import { ChurrosStarIcon } from '../../shared/icons/ChurrosIcons';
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
  const [duplicateConflict, setDuplicateConflict] = useState(false);

  const isSubmitDisabled = loading || (tab === 'register' && !acceptedPrivacy);

  async function handleLoyaltySubmit(e: FormEvent) {
    e.preventDefault();
    if (isSubmitDisabled) return;
    setError('');
    setDuplicateConflict(false);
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
        playTactileSuccess();
        onSuccess(card);
      } else {
        const payload =
          lookupMode === 'phone' ? { phone } : { loyaltyCode: loyaltyCode.trim(), phoneLast4 };
        const card = await publicApi.lookup(payload);
        playTactileSuccess();
        onSuccess(card);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setDuplicateConflict(true);
      }
      setError(err instanceof ApiError ? err.message : 'Não foi possível concluir agora.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="w-full max-w-md rounded-[32px] bg-[#FAF6F2] p-6 text-[#1F140E] shadow-2xl border border-[#E8A85A]/30">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-[#9A4707]">{config.subtitle}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#1F140E] text-balance">
            {config.modalHeadline}
          </h1>
        </div>
        <div
          style={{ backgroundColor: config.surfaceDarkColor }}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-[#E8A85A] overflow-hidden"
        >
          <BrandMark config={config} size={24} />
        </div>
      </div>

      <div className="mb-5 rounded-xl bg-[#EFE6DD] p-3.5 border border-[#24160E]/10">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#1F140E]">
          <ChurrosStarIcon size={18} style={{ color: config.primaryColor }} />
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
            setDuplicateConflict(false);
          }}
          style={tab === 'register' ? { backgroundColor: config.surfaceDarkColor } : undefined}
          className={`min-h-[44px] rounded-xl px-3 text-sm font-semibold transition-colors cursor-pointer ${
            tab === 'register' ? 'text-[#FAF6F2]' : 'text-[#5E473A] hover:text-[#1F140E]'
          }`}
        >
          Quero meu número
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('lookup');
            setError('');
            setDuplicateConflict(false);
          }}
          style={tab === 'lookup' ? { backgroundColor: config.surfaceDarkColor } : undefined}
          className={`min-h-[44px] rounded-xl px-3 text-sm font-semibold transition-colors cursor-pointer ${
            tab === 'lookup' ? 'text-[#FAF6F2]' : 'text-[#5E473A] hover:text-[#1F140E]'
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
          <div role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800 border border-red-200 space-y-2">
            <p>{error}</p>
            {duplicateConflict && (
              <button
                type="button"
                onClick={() => {
                  setTab('lookup');
                  setLookupMode('phone');
                  setError('');
                  setDuplicateConflict(false);
                }}
                className="font-semibold underline text-[#9A4707] cursor-pointer"
              >
                Consultar meus pontos agora
              </button>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitDisabled}
          style={!isSubmitDisabled ? { backgroundColor: config.primaryColor } : undefined}
          className={`min-h-[48px] w-full rounded-full px-6 py-3 text-base font-semibold transition-colors ${
            isSubmitDisabled
              ? 'bg-stone-300 text-stone-500 cursor-not-allowed'
              : 'text-white hover:opacity-95 cursor-pointer'
          }`}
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

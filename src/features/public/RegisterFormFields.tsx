import { formatBirthDateInput, formatBrPhoneInput } from '../../shared/formatters';

interface RegisterFormFieldsProps {
  name: string;
  phone: string;
  birthDayMonth: string;
  acceptedPrivacy: boolean;
  website: string;
  onNameChange: (v: string) => void;
  onPhoneChange: (v: string) => void;
  onBirthChange: (v: string) => void;
  onPrivacyChange: (v: boolean) => void;
  onWebsiteChange: (v: string) => void;
  onNavigate: (path: string) => void;
}

export function RegisterFormFields({
  name,
  phone,
  birthDayMonth,
  acceptedPrivacy,
  website,
  onNameChange,
  onPhoneChange,
  onBirthChange,
  onPrivacyChange,
  onWebsiteChange,
  onNavigate
}: RegisterFormFieldsProps) {
  return (
    <>
      <input
        type="text"
        name="website"
        value={website}
        onChange={(e) => onWebsiteChange(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden="true"
      />
      <div>
        <label htmlFor="reg-name" className="mb-1 block text-xs font-semibold text-[#4A3528]">
          Seu nome
        </label>
        <input
          id="reg-name"
          type="text"
          required
          minLength={2}
          maxLength={80}
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          placeholder="Ex.: Maria Clara"
          className="min-h-[48px] w-full rounded-xl border border-[#24160E]/20 bg-white px-3.5 text-base text-[#1F140E] focus:border-[#B45309] focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="reg-phone" className="mb-1 block text-xs font-semibold text-[#4A3528]">
          WhatsApp (com DDD)
        </label>
        <input
          id="reg-phone"
          type="tel"
          required
          inputMode="numeric"
          value={phone}
          onChange={(e) => onPhoneChange(formatBrPhoneInput(e.target.value))}
          placeholder="(31) 99999-9999"
          className="min-h-[48px] w-full rounded-xl border border-[#24160E]/20 bg-white px-3.5 text-base text-[#1F140E] focus:border-[#B45309] focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="reg-bday" className="mb-1 block text-xs font-semibold text-[#4A3528]">
          Data de nascimento (opcional)
        </label>
        <input
          id="reg-bday"
          type="text"
          inputMode="numeric"
          maxLength={10}
          value={birthDayMonth}
          onChange={(e) => onBirthChange(formatBirthDateInput(e.target.value))}
          placeholder="DD/MM/AAAA"
          className="min-h-[48px] w-full rounded-xl border border-[#24160E]/20 bg-white px-3.5 text-base text-[#1F140E] focus:border-[#B45309] focus:outline-none"
        />
      </div>

      <label className="flex items-start gap-2.5 pt-1 text-xs leading-relaxed text-[#4A3528] cursor-pointer">
        <input
          type="checkbox"
          checked={acceptedPrivacy}
          onChange={(e) => onPrivacyChange(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#24160E]/30 accent-[#B45309]"
        />
        <span>
          Concordo em usar meu nome e WhatsApp para o programa de fidelidade conforme a{' '}
          <a
            href="/cupom/privacidade"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/cupom/privacidade');
            }}
            className="font-semibold underline text-[#9A4707]"
          >
            Política de Privacidade
          </a>
          .
        </span>
      </label>
    </>
  );
}

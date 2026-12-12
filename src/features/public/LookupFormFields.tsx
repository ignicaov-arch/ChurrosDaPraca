import { formatBrPhoneInput } from '../../shared/formatters';

interface LookupFormFieldsProps {
  lookupMode: 'phone' | 'code';
  phone: string;
  loyaltyCode: string;
  phoneLast4: string;
  onModeChange: (m: 'phone' | 'code') => void;
  onPhoneChange: (v: string) => void;
  onCodeChange: (v: string) => void;
  onLast4Change: (v: string) => void;
}

export function LookupFormFields({
  lookupMode,
  phone,
  loyaltyCode,
  phoneLast4,
  onModeChange,
  onPhoneChange,
  onCodeChange,
  onLast4Change
}: LookupFormFieldsProps) {
  return (
    <>
      <div className="flex gap-2 text-xs font-semibold">
        <button
          type="button"
          onClick={() => onModeChange('phone')}
          className={`min-h-[40px] flex-1 rounded-xl border px-3 cursor-pointer ${
            lookupMode === 'phone'
              ? 'border-[#B45309] bg-[#FDF2E6] text-[#9A4707]'
              : 'border-[#24160E]/15 bg-white text-[#5E473A]'
          }`}
        >
          Por WhatsApp
        </button>
        <button
          type="button"
          onClick={() => onModeChange('code')}
          className={`min-h-[40px] flex-1 rounded-xl border px-3 cursor-pointer ${
            lookupMode === 'code'
              ? 'border-[#B45309] bg-[#FDF2E6] text-[#9A4707]'
              : 'border-[#24160E]/15 bg-white text-[#5E473A]'
          }`}
        >
          Por número
        </button>
      </div>

      {lookupMode === 'phone' ? (
        <div>
          <label htmlFor="look-phone" className="mb-1 block text-xs font-semibold text-[#4A3528]">
            WhatsApp cadastrado
          </label>
          <input
            id="look-phone"
            type="tel"
            required
            inputMode="numeric"
            value={phone}
            onChange={(e) => onPhoneChange(formatBrPhoneInput(e.target.value))}
            placeholder="(31) 99999-9999"
            className="min-h-[48px] w-full rounded-xl border border-[#24160E]/20 bg-white px-3.5 text-base text-[#1F140E]"
          />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="look-code" className="mb-1 block text-xs font-semibold text-[#4A3528]">
              Número de fidelidade
            </label>
            <input
              id="look-code"
              type="text"
              required
              inputMode="numeric"
              maxLength={6}
              value={loyaltyCode}
              onChange={(e) => onCodeChange(e.target.value.replace(/\D+/g, ''))}
              placeholder="3421"
              className="min-h-[48px] w-full rounded-xl border border-[#24160E]/20 bg-white px-3.5 text-base text-[#1F140E]"
            />
          </div>
          <div>
            <label htmlFor="look-last4" className="mb-1 block text-xs font-semibold text-[#4A3528]">
              4 últimos dígitos
            </label>
            <input
              id="look-last4"
              type="text"
              required
              inputMode="numeric"
              maxLength={4}
              value={phoneLast4}
              onChange={(e) => onLast4Change(e.target.value.replace(/\D+/g, ''))}
              placeholder="1234"
              className="min-h-[48px] w-full rounded-xl border border-[#24160E]/20 bg-white px-3.5 text-base text-[#1F140E]"
            />
          </div>
        </div>
      )}
    </>
  );
}

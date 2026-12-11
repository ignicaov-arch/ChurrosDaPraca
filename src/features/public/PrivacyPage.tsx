import type { PublicProgramConfig } from '../../shared/types';

interface PrivacyPageProps {
  config: PublicProgramConfig;
  onNavigate: (path: string) => void;
}

export function PrivacyPage({ config, onNavigate }: PrivacyPageProps) {
  return (
    <section className="w-full max-w-2xl rounded-[32px] bg-[#FAF6F2] p-6 text-[#1F140E] shadow-2xl border border-[#E8A85A]/30 sm:p-8">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Política de Privacidade (LGPD)</h1>
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="min-h-[44px] rounded-full bg-[#24160E] px-4 text-xs font-semibold text-[#FAF6F2] cursor-pointer"
        >
          Voltar ao cartão
        </button>
      </div>

      <div className="space-y-4 text-sm leading-relaxed text-[#4A3528]">
        <p>
          O programa de fidelidade <strong>{config.brandName}</strong> coleta apenas o mínimo
          necessário para identificar seu cartão digital (#Número): seu nome, telefone WhatsApp e,
          opcionalmente, dia e mês de aniversário.
        </p>
        <p>
          <strong>Finalidade exclusiva:</strong> contabilizar pontos das suas compras no balcão e
          validar o resgate de prêmios. Não compartilhamos nem vendemos seus dados para terceiros.
        </p>
        <p>
          <strong>Seus direitos (Art. 18 da Lei 13.709/2018):</strong> diretamente no seu cartão
          digital você pode exportar seus dados em formato JSON ou solicitar a exclusão e
          anonimização imediata do cadastro.
        </p>
        <p>
          <strong>Encarregado de Dados (DPO):</strong> para dúvidas ou solicitações adicionais,
          escreva para <span className="font-semibold text-[#1F140E]">{config.dpoEmail}</span>.
        </p>
      </div>
    </section>
  );
}

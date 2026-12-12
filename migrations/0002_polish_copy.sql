-- Atualiza textos padrao do programa de fidelidade sem travessoes ou jargoes tecnicos

UPDATE program_settings
SET
  subtitle = 'Clube de Fidelidade',
  modal_headline = 'Receba seu número de fidelidade na hora',
  modal_cta_text = 'Gerar meu número agora',
  counter_tagline = 'Informe seu número no balcão a cada pedido.',
  updated_at = datetime('now')
WHERE id = 1;

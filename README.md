# Churros da Praça | Sistema de Fidelidade via QR Code

Aplicação web de fidelidade com cartão digital via QR Code e painel administrativo protegido, construída sobre **Cloudflare Workers, Static Assets, D1, KV e R2**.

## Rotas de Produção

- **Cartão e cadastro via QR Code:** `https://igshub.com.br/cupom`
- **Painel administrativo:** `https://igshub.com.br/adminchurros`
- **Política de Privacidade (LGPD):** `https://igshub.com.br/cupom/privacidade`

## Arquitetura

- **Edge Worker (`src/worker/`):** API Hono com cabeçalhos de segurança, validação estrita com Zod, autenticação administrativa por token com cookie `HttpOnly` e proteção CSRF.
- **Domínio (`src/domain/`):** Regras puras de fidelidade, cálculo de pontuação em centavos inteiros, HMAC/JWT e validação de Magic Bytes de imagem.
- **Infraestrutura (`src/infra/`):** Repositórios D1 com queries parametrizadas (`.bind()`), transações atômicas, cache e rate limit distribuído em KV e armazenamento de mídia no R2.
- **Interface (`src/features/`):** Experiência responsiva para o cliente no balcão e painel administrativo com lançamento de pontos, regras do programa, upload de fundo e placa QR Code imprimível.

## Desenvolvimento Local

```bash
npm install
npm run typecheck
npm run lint
npm test
npm run build
```

## Deploy Cloudflare

```bash
npm run db:migrate:remote
npm run build
npm run deploy
```

Segredos de produção (`ADMIN_ACCESS_TOKEN`, `SESSION_SECRET`, `CSRF_SECRET`, `IP_HMAC_SECRET`) são configurados exclusivamente via `wrangler secret put`.

# ADR 001 — Stack TypeScript e Monólito Modular Fullstack

- **Status:** Aceito
- **Data:** 2026-12-02

## Contexto

O projeto **Quanto Fica** tem como objetivo aumentar a transparência de custos em serviços financeiros, começando por financiamento imobiliário (comparativo SAC vs. PRICE) e evoluindo para consórcios, veículos, cartão de crédito e câmbio. Precisamos de uma arquitetura ágil para entregar valor rápido, mas modular o suficiente para escalar novas verticais e servir como peça central de portfólio.

## Decisão

Adotar um **Monólito Modular Fullstack** em **TypeScript (`strict: true`)** com **Next.js (App Router)**:

1. **`src/domain`**: Motor financeiro 100% TypeScript puro, sem dependências de React, Next.js ou banco de dados. Usa o *Strategy Pattern* via contratos comuns (`FinancialProductCalculator`) para suportar novos produtos financeiros sem reescrever a base.
2. **`src/application`**: Casos de uso e schemas **Zod** para validação em runtime na fronteira de entrada (formulários, query params e APIs).
3. **`src/infra`**: Implementações externas — **PostgreSQL (Neon)** + **Drizzle ORM**, **Better Auth** e codec de URL compartilhável.
4. **`src/components` e `src/app`**: Camada de apresentação com **Tailwind CSS v4** e **shadcn/ui**.

## Alternativas Consideradas

- **Monorepo com Backend dedicado (Fastify/NestJS):** Rejeitado para o MVP por adicionar complexidade operacional (CORS, deploy duplo, sincronização de ambiente) sem ganho imediato ao usuário final. Como `src/domain` é desacoplado, uma futura extração para API independente é trivial.

## Consequências

- **Positivas:** Deploy único na Vercel, SEO nativo para calculadoras financeiras, tipagem ponta a ponta e curva ágil de entrega.
- **Negativas:** Disciplina necessária para não importar módulos de `infra` ou `app` dentro de `domain`.

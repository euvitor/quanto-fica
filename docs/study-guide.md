# Guia de Estudo & Defesa Técnica — Quanto Fica

Este documento organiza **toda a arquitetura, decisões técnicas, trade-offs e fundamentos** do **Quanto Fica** ([quantofica.euvitor.dev](https://quantofica.euvitor.dev)) para você dominar e explicar com segurança em entrevistas técnicas.

---

## 1. Pitch de 30 Segundos (Visão de Produto)

> "O **Quanto Fica** é uma plataforma web de transparência em custos financeiros construída em **TypeScript** com **Next.js (App Router)**. Hoje ela permite simular e comparar **Financiamento Imobiliário (SAC × PRICE)** e **Consórcio** sem exigir login, revelando juros compostos, seguros obrigatórios (MIP/DFI), taxas de administração, reajuste anual (INCC) e o **Custo Efetivo Total (CET)**. Quem quiser também pode criar uma conta para salvar, editar e comparar cenários no **PostgreSQL (Neon)**."

---

## 2. Arquitetura: Monólito Modular Fullstack

O projeto segue um **Monólito Modular** com separação estrita de camadas (inspirado em *Clean Architecture* e *DDD*):

```text
src/
├── domain/        # Regras financeiras puras (100% TypeScript + decimal.js, zero React/Next/DB)
├── application/   # Schemas Zod e casos de uso (orquestração e validação de fronteira)
├── infra/         # Banco (Drizzle/Neon), Auth (Better Auth) e codecs de URL
├── components/    # Design System (Tailwind v4 + shadcn/ui) e interface do simulador
└── app/           # Rotas Next.js App Router (páginas SSR/PPR e Route Handlers API)
```

### Por que Monólito Modular e não Microsserviços ou Backend separado?
- **Trade-off consciente:** No estágio atual do produto, separar frontend e backend em dois repositórios/servidores adicionaria latência de rede, CORS, duplo deploy e duplicação de contratos sem ganho real para o usuário.
- **Desacoplamento real:** Como `src/domain` não importa nada de React, Next.js ou Drizzle, se amanhã o projeto precisar de uma API dedicada (Fastify/NestJS) ou de um CLI, o motor financeiro inteiro é extraído sem reescrever uma linha de regra de negócio.
- **Referência:** [ADR 001 — Stack e Monólito Modular](adr/001-stack-e-monolito-modular.md).

### Extensibilidade com Strategy Pattern
Em [src/domain/shared/types.ts](../src/domain/shared/types.ts), definimos o contrato:
```ts
export interface FinancialProductCalculator<TInput, TOutput> {
  readonly productId: string;
  calculate(input: TInput): TOutput;
}
```
- `RealEstateComparator` ([compare.ts](../src/domain/real-estate/compare.ts)) e `ConsortiumCalculator` ([calculator.ts](../src/domain/consortium/calculator.ts)) implementam essa interface.
- Novas verticais (Financiamento de Veículos, Cartão de Crédito, Câmbio) entram como novos módulos em `src/domain/` sem alterar os existentes (*Open/Closed Principle*).

---

## 3. Precisão Numérica e Matemática Financeira

### Por que `decimal.js` em vez de `number`?
- Em JavaScript/TypeScript, `number` usa ponto flutuante binário IEEE 754 de 64 bits (`0.1 + 0.2 === 0.30000000000000004`).
- Em 360 ou 420 meses de juros compostos, erros de representação acumulam divergências em centavos.
- Em [src/domain/shared/money.ts](../src/domain/shared/money.ts), configuramos `Decimal.set({ precision: 20, rounding: Decimal.ROUND_HALF_UP })` — equivalente ao `BigDecimal` com `RoundingMode.HALF_UP` do Java.
- **Referência:** [ADR 002 — Precisão Decimal](adr/002-precisao-decimal-motor-financeiro.md).

### Regras Financeiras Implementadas
1. **Conversão Exponencial da Taxa (Padrão Bancário Brasileiro):**
   - Bancos informam taxa efetiva anual, mas o cálculo mensal é composto: $i_m = (1 + i_a)^{1/12} - 1$ (`annualPercentToMonthlyDecimal`).
2. **SAC vs. PRICE ([schedule-runner.ts](../src/domain/real-estate/schedule-runner.ts)):**
   - Loop único parametrizado pelo sistema (`SAC` ou `PRICE`) para evitar duplicação das regras de seguros, tarifas e amortização extra.
   - **SAC:** amortização constante; parcela cai todo mês.
   - **PRICE:** parcela-base constante (fórmula francesa); juros maiores no início.
   - **Seguros e Tarifas:** MIP incide sobre o saldo devedor; DFI sobre o valor do imóvel; taxa administrativa é fixa mensal.
   - **Amortização Extraordinária:** suporta `reduce_term` (mantém o ritmo e quita antes) e `reduce_installment` (recalcula parcela restante mantendo o prazo).
3. **Cálculo do CET via TIR ([cet.ts](../src/domain/shared/cet.ts)):**
   - O **Custo Efetivo Total** é a Taxa Interna de Retorno (TIR) que iguala o valor líquido recebido à soma dos fluxos mensais descontados (incluindo juros, seguros, taxas e lances).
   - Implementado com **Newton-Raphson** (convergência rápida) + **fallback por bissecção** (garante estabilidade mesmo em fluxos atípicos).
4. **Consórcio ([calculator.ts](../src/domain/consortium/calculator.ts)):**
   - Baseado na Lei nº 11.795/2008: Fundo Comum + Taxa de Administração Total + Fundo de Reserva + Seguro Prestamista + Reajuste anual (INCC/IPCA a cada 12 meses).
   - **Lance:** diferencia **Recurso Próprio** (desembolso do bolso abatido do saldo) de **Lance Embutido** (descontado da própria carta de crédito, reduzindo o crédito líquido recebido).

---

## 4. Banco de Dados, ORM e Autenticação

### PostgreSQL (Neon) + Drizzle ORM
- **Por que Neon:** Postgres *serverless* que escala a zero no free tier e acorda em milissegundos (sem pausar projetos inativos por 7 dias). Usa `@neondatabase/serverless` via HTTP em [src/infra/db/index.ts](../src/infra/db/index.ts), ideal para funções *serverless* na Vercel.
- **Por que Drizzle:** *SQL-first*, tipagem 100% TypeScript sem geração pesada de runtime, ótimo controle de índices e *cold start* mínimo.
- **Modelagem Polimórfica ([schema.ts](../src/infra/db/schema.ts)):**
  - A tabela `saved_simulations` usa `productId` (`"real-estate-financing"` ou `"real-estate-consortium"`) + colunas `jsonb` tipadas (`inputJson`, `summaryJson`), permitindo armazenar múltiplas verticais sem migrações constantes.
  - **Índices:** índice composto `(user_id, created_at)` para listagem rápida em `/saved`, e índice único `(user_id, lower(trim(title)))` para impedir títulos duplicados em nível de banco.

### Better Auth (Self-Hosted)
- Em [src/infra/auth/auth.ts](../src/infra/auth/auth.ts), o Better Auth roda dentro do próprio Next.js conectado ao mesmo Postgres via `drizzleAdapter`.
- **Por que Better Auth em vez de SaaS externo (Clerk/Auth0):** zero *vendor lock-in*, controle total das tabelas `user`, `session`, `account`, `verification`, e sem limite de usuários ativos no plano gratuito.

---

## 5. Segurança, Validação e Idempotência

1. **Validação de Fronteira com Zod:**
   - Todos os inputs de formulários, query strings (`simulation-codec.ts`, `consortium-codec.ts`) e payloads de API (`simulation-payload.ts`) passam por schemas Zod antes de tocar no domínio ou banco.
   - **Regra de ouro Fullstack:** o servidor **nunca confia** em totais ou resumos enviados pelo cliente — `POST` e `PATCH` sempre recalculam o resumo no servidor (`runRealEstateSimulation` / `runConsortiumSimulation`) antes de gravar `summaryJson`.
2. **Controle de Acesso & Sanitização:**
   - Rotas `PATCH` e `DELETE` em [simulations/[id]/route.ts](../src/app/api/simulations/[id]/route.ts) validam `id` com `z.string().uuid()` (evitando erro `500` de sintaxe no Postgres) e filtram sempre por `and(eq(id, ...), eq(userId, session.user.id))` (prevenindo IDOR).
   - O parâmetro `returnTo` em [saved/page.tsx](../src/app/saved/page.tsx) só é aceito se começar com `/` e não com `//` (prevenindo *Open Redirect*).
   - Headers de segurança configurados em [next.config.ts](../next.config.ts): `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy` e `Permissions-Policy`.
3. **Idempotência e Concorrência:**
   - `POST /api/simulations` verifica duplicidade de título (`409 Conflict`) e trata o erro `23505` (*unique violation* do Postgres) para evitar registros duplicados em *race conditions* de cliques simultâneos.

---

## 6. Frontend, Performance e UX

- **Next.js 16 App Router (`cacheComponents` + `partialPrefetching`):** uso de `<Suspense>` ao redor de `searchParams` e `headers()` para manter o shell estático rápido e fazer streaming apenas da parte dinâmica.
- **Code-splitting de gráficos:** `AmortizationCharts` e `ConsortiumCharts` (Recharts) são carregados sob demanda com `next/dynamic` (`ssr: false`), evitando peso extra no bundle inicial do Modo Enxuto.
- **Hidratação limpa sem mismatch:** [theme-provider.tsx](../src/components/theme-provider.tsx) usa `useSyncExternalStore` (retornando `"light"` no SSR e sincronizando `localStorage`/`matchMedia` no cliente), eliminando erros de hidratação no Next.js.
- **Design System & Premium UX Craft:**
  - **Progressive Disclosure** ([ADR 003](adr/003-design-system-e-progressive-disclosure.md)): 4 campos essenciais no Modo Enxuto → toggle **Análise completa** para custos ocultos, gráficos e tabela.
  - **Split Container com Guia Contextual** + **dica inline no mobile** + **máscara pt-BR natural** ([number-format.ts](../src/lib/number-format.ts)).
  - **Reversibilidade (`<UndoToast />`):** barra de countdown de 5–6s com *Optimistic UI* ao limpar o formulário ou excluir um cenário em `/saved`.
  - **Select acessível (`shadcn/ui` / Base UI):** `alignItemWithTrigger={false}` para nunca tampar o campo ao abrir.

---

## 7. Qualidade, Testes e CI/CD

- **Testes Unitários (Vitest — 19 testes em 6 suítes):** validam precisão matemática (`SAC`, `PRICE`, `CET`, `Consórcio`), schemas Zod, codecs de URL e formatadores.
- **Testes E2E (Playwright — 7 testes em Chromium real):** rodam contra o build de produção na porta `3005`, cobrindo simulação manual, Análise completa, URL compartilhável, Limpar/Desfazer, modal de salvar, modo edição e Consórcio.
- **GitHub Actions ([ci.yml](../.github/workflows/ci.yml)):** a cada push/PR na `main`, executa `typecheck` → `lint` → `test` → `build` → `test:e2e`.

---

## 8. Top 10 Perguntas de Entrevista (e Como Responder)

1. **"Por que você usou `decimal.js` em vez de `number`?"**
   - Explique IEEE 754 (`0.1 + 0.2 !== 0.3`), acúmulo de erro em 360 parcelas e como `ROUND_HALF_UP` garante precisão bancária.
2. **"Como você calculou o CET?"**
   - Explique que o CET é a TIR dos desembolsos reais (juros + seguros + taxas) contra o valor líquido recebido, resolvida via Newton-Raphson com fallback para bissecção.
3. **"Por que Monólito Modular em Next.js e não microsserviços?"**
   - Explique velocidade de entrega, ausência de latência de rede/CORS, e que o isolamento de `src/domain` permite extrair o motor financeiro a qualquer momento.
4. **"Como o código está preparado para crescer para outros produtos?"**
   - Cite o *Strategy Pattern* (`FinancialProductCalculator`), os dois calculadores existentes (`RealEstateComparator` e `ConsortiumCalculator`) e a modelagem polimórfica com `productId` + `jsonb` no Postgres.
5. **"Como você garante segurança nas APIs de simulações salvas?"**
   - Validação Zod na entrada, recálculo do resumo no servidor (nunca confiar no cliente), validação UUID do parâmetro de rota, filtro por `userId` da sessão (anti-IDOR) e headers de segurança.
6. **"Como você evitou erros de hidratação no tema Dark/Light?"**
   - Explique o uso de `useSyncExternalStore` com snapshot determinístico no servidor (`"light"`), evitando divergência entre HTML SSR e primeiro render do cliente.
7. **"O que acontece se dois cliques simultâneos tentarem salvar o mesmo título?"**
   - Botão trava em `saving`, a API checa duplicidade retornando `409`, e um índice único funcional `(user_id, lower(trim(title)))` no Postgres captura qualquer *race condition* (`23505`).
8. **"Como você otimizou a performance inicial da página?"**
   - `Suspense` para streaming com *Partial Prerendering*, `next/dynamic` para carregar o Recharts apenas na Análise completa, e índice composto no Postgres para `/saved`.
9. **"Como funciona a estratégia de testes?"**
   - Base rápida de testes unitários (Vitest) para regras matemáticas e fronteiras Zod, combinada com testes E2E (Playwright) apenas nos fluxos críticos de ponta a ponta no CI.
10. **"Qual foi o maior desafio de UX que você resolveu?"**
    - Reduzir sobrecarga cognitiva usando *Progressive Disclosure* + *Split Container* com guia contextual, preservando dados em erros de validação e oferecendo reversibilidade (*UndoToast*) sem modais destrutivos.

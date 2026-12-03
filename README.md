# Quanto Fica

> **Transparência real em serviços financeiros.** Compare **SAC** e **PRICE**, enxergue juros compostos, seguros (MIP/DFI), taxas e o **Custo Efetivo Total (CET)** antes de assinar o contrato.

**Acesse em produção:** [quantofica.euvitor.dev](https://quantofica.euvitor.dev)

---

## Por que este projeto existe

Contratos financeiros costumam esconder o custo real por trás de parcelas aparentemente baixas. O **Quanto Fica** nasce com foco em **educação e transparência financeira**, começando pelo **Financiamento Imobiliário** e estruturado para expandir para **Consórcio**, **Financiamento de Veículos**, **Cartão de Crédito** e **Câmbio Internacional**.

---

## Principais Funcionalidades (MVP)

- **Acesso imediato sem login:** simule e compare SAC vs. PRICE em tempo real assim que abrir a página.
- **Progressive Disclosure (Modo Enxuto → Análise Completa):**
  - **Modo Enxuto:** 4 campos essenciais (Valor do imóvel, Entrada, Prazo, Taxa de juros) e comparativo direto de parcelas, juros totais e economia.
  - **Análise Completa:** inclui seguros **MIP** e **DFI**, taxa de administração, **amortização extraordinária** (redução de prazo ou redução de parcela), cálculo de **CET via TIR**, gráficos interativos e tabela paginada mês a mês.
- **URL Compartilhável:** toda simulação gera uma query string validada com Zod para compartilhar cenários com um clique.
- **Persistência Opcional (`/saved`):** autenticação via **Better Auth** e histórico salvo em **PostgreSQL (Neon)** com **Drizzle ORM**.

---

## Stack Tecnológica

| Camada | Tecnologia |
| :--- | :--- |
| Linguagem | TypeScript (`strict: true`) |
| Framework | Next.js (App Router) |
| Precisão Numérica | `decimal.js` (`ROUND_HALF_UP`) |
| Validação de Contratos | Zod |
| Estilização & UI | Tailwind CSS v4 + shadcn/ui + Lucide Icons |
| Gráficos | Recharts |
| Banco & ORM | PostgreSQL (Neon) + Drizzle ORM |
| Autenticação | Better Auth |
| Testes | Vitest + Playwright (E2E) |

---

## Arquitetura (Monólito Modular)

```text
src/
├── domain/        # Motor financeiro 100% TypeScript puro (zero dependência de React/Next/DB)
├── application/   # Schemas Zod e casos de uso
├── infra/         # Drizzle/Neon, Better Auth e codec de URL compartilhável
├── components/    # Design System (FinTech Editorial) e componentes do simulador
└── app/           # Rotas Next.js App Router e APIs
```

### Decisões de Arquitetura (ADRs)
- [ADR 001 — Stack TypeScript e Monólito Modular](docs/adr/001-stack-e-monolito-modular.md)
- [ADR 002 — Precisão Numérica com `decimal.js`](docs/adr/002-precisao-decimal-motor-financeiro.md)
- [ADR 003 — Design System e Progressive Disclosure](docs/adr/003-design-system-e-progressive-disclosure.md)

---

## Como Rodar Localmente

```bash
# 1. Instalar dependências
npm install

# 2. (Opcional) Configurar banco Neon e autenticação
cp .env.example .env.local
# Preencha DATABASE_URL e BETTER_AUTH_SECRET, depois rode:
npx drizzle-kit push

# 3. Iniciar servidor de desenvolvimento
npm run dev
```

### Comandos de Verificação

```bash
npm run typecheck   # Checagem estrita TypeScript
npm run lint        # ESLint
npm run test        # Testes unitários do motor financeiro e codec URL (Vitest)
npm run build       # Build de produção Next.js
npm run test:e2e    # Testes End-to-End no navegador (Playwright)
```

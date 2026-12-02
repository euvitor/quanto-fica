# ADR 003 — Design System "FinTech Editorial" e Progressive Disclosure

- **Status:** Aceito
- **Data:** 2026-12-02

## Contexto

Calculadoras financeiras costumam falhar por dois extremos: ou são simplistas demais (escondem seguros, taxa de administração e CET), ou exibem dezenas de campos técnicos logo na primeira tela, afastando o usuário comum.

## Decisão

1. **Progressive Disclosure (Revelação Progressiva):**
   - A tela inicial apresenta apenas **4 campos essenciais** (Valor do imóvel, Entrada, Prazo e Taxa de juros) com resultado comparativo imediato SAC vs. PRICE.
   - O toggle **Análise completa** revela sob demanda os custos adicionais (MIP, DFI, taxa de administração), amortização extraordinária, gráficos interativos e tabela mês a mês.
2. **Design System com `shadcn/ui` + Tokens Semânticos:**
   - Uso de `tabular-nums` em todos os valores monetários para alinhamento vertical.
   - Tokens semânticos explícitos (`--economy` em esmeralda para economia e `--cost` em âmbar/coral para juros e custos) com suporte completo a Light e Dark Mode.

## Consequências

- **Positivas:** Baixa fricção na entrada (zero login obrigatório) combinada com profundidade técnica para análises detalhadas.
- **Negativas:** Exige sincronização cuidadosa entre o estado enxuto e o completo ao gerar URLs compartilháveis (resolvido em `src/infra/url/simulation-codec.ts`).

# ADR 002 — Precisão Numérica com `decimal.js` no Motor Financeiro

- **Status:** Aceito
- **Data:** 2026-12-02

## Contexto

Em JavaScript/TypeScript, o tipo primitivo `number` segue o padrão IEEE 754 de ponto flutuante binário de 64 bits. Isso gera imprecisões clássicas (`0.1 + 0.2 === 0.30000000000000004`) que, acumuladas ao longo de 360 ou 420 meses de juros compostos, produzem divergências em centavos no saldo devedor, parcelas e CET.

## Decisão

- Todo cálculo financeiro em `src/domain` deve operar com **`decimal.js`** (`Decimal`), mantendo precisão interna alta (20 dígitos significativos) e aplicando arredondamento financeiro (`ROUND_HALF_UP`) para 2 casas decimais apenas na materialização das parcelas e totais.
- Os resultados retornam valores numéricos arredondados para exibição/gráficos e totais consistentes, garantindo que a soma das amortizações feche com o principal financiado (ajustando eventuais resquícios de centavos na última parcela).

## Consequências

- **Positivas:** Eliminação de bugs de ponto flutuante, previsibilidade matemática idêntica à de sistemas financeiros em Java (`BigDecimal`), e facilidade de validação em testes unitários.
- **Negativas:** Sintaxe ligeiramente mais verbosa (`.plus()`, `.times()`, `.div()`), encapsulada dentro de helpers em `src/domain/shared/money.ts`.

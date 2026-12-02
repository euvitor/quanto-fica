/**
 * Base Strategy Pattern contract for all financial product calculators in Quanto Fica.
 * Future verticals (Consórcio, Veículos, Cartão de Crédito, Câmbio) implement this interface.
 */
export interface FinancialProductCalculator<TInput, TOutput> {
  readonly productId: string;
  calculate(input: TInput): TOutput;
}

export type AmortizationSystem = "SAC" | "PRICE";

export type ExtraAmortizationMode = "reduce_term" | "reduce_installment";

import { z } from "zod";

export const consortiumBidTypeSchema = z.enum([
  "none",
  "own_resources",
  "embedded",
]);

export const consortiumBidEffectSchema = z.enum([
  "reduce_term",
  "reduce_installment",
]);

export const consortiumInputSchema = z
  .object({
    creditValue: z
      .number({ message: "Informe um valor válido para a carta" })
      .min(10_000, "O valor mínimo da carta é R$ 10.000")
      .max(100_000_000, "Valor máximo excedido"),
    termMonths: z
      .number({ message: "Informe um prazo válido" })
      .int("O prazo deve ser um número inteiro de meses")
      .min(12, "O prazo mínimo é 12 meses")
      .max(300, "O prazo máximo é 300 meses (25 anos)"),
    adminFeePercent: z
      .number({ message: "Informe uma taxa de administração válida" })
      .min(0, "A taxa não pode ser negativa")
      .max(60, "Taxa máxima suportada é 60%"),
    reserveFundPercent: z
      .number({ message: "Informe um fundo de reserva válido" })
      .min(0, "O fundo de reserva não pode ser negativo")
      .max(20, "Fundo de reserva máximo é 20%")
      .default(0),
    annualIndexRate: z
      .number()
      .min(0, "O reajuste não pode ser negativo")
      .max(30, "Reajuste anual máximo é 30%")
      .default(0),
    lifeInsuranceMonthlyPercent: z
      .number()
      .min(0, "O seguro não pode ser negativo")
      .max(2, "Seguro mensal máximo é 2%")
      .default(0),
    bidType: consortiumBidTypeSchema.default("none"),
    bidPercent: z
      .number()
      .min(0, "O lance não pode ser negativo")
      .max(100, "O lance não pode ultrapassar 100% da carta")
      .default(0),
    bidMonth: z
      .number()
      .int("Informe um mês inteiro")
      .min(1, "O mês mínimo é 1")
      .max(300, "O mês máximo é 300")
      .default(12),
    bidEffect: consortiumBidEffectSchema.default("reduce_installment"),
  })
  .refine((data) => data.bidMonth <= data.termMonths, {
    message: "O mês do lance não pode ser maior que o prazo do grupo",
    path: ["bidMonth"],
  });

export type ConsortiumInputDTO = z.infer<typeof consortiumInputSchema>;

export const DEFAULT_CONSORTIUM_INPUT: ConsortiumInputDTO = {
  creditValue: 300_000,
  termMonths: 180,
  adminFeePercent: 18,
  reserveFundPercent: 2,
  annualIndexRate: 5,
  lifeInsuranceMonthlyPercent: 0.03,
  bidType: "none",
  bidPercent: 0,
  bidMonth: 12,
  bidEffect: "reduce_installment",
};

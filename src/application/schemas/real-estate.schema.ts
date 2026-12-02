import { z } from "zod";

export const extraAmortizationModeSchema = z.enum([
  "reduce_term",
  "reduce_installment",
]);

export const realEstateInputSchema = z
  .object({
    propertyValue: z
      .number({ message: "Informe um valor válido para o imóvel" })
      .min(10_000, "O valor mínimo do imóvel é R$ 10.000")
      .max(100_000_000, "Valor máximo excedido"),
    downPayment: z
      .number({ message: "Informe um valor válido para a entrada" })
      .min(0, "A entrada não pode ser negativa"),
    termMonths: z
      .number({ message: "Informe um prazo válido" })
      .int("O prazo deve ser um número inteiro de meses")
      .min(12, "O prazo mínimo é 12 meses (1 ano)")
      .max(420, "O prazo máximo é 420 meses (35 anos)"),
    annualInterestRate: z
      .number({ message: "Informe uma taxa de juros válida" })
      .min(0, "A taxa de juros não pode ser negativa")
      .max(50, "Taxa anual máxima suportada é 50%"),
    monthlyAdminFee: z
      .number()
      .min(0, "Taxa de administração não pode ser negativa")
      .max(5_000)
      .default(0),
    mipAnnualRate: z
      .number()
      .min(0, "Seguro MIP não pode ser negativo")
      .max(10)
      .default(0),
    dfiAnnualRate: z
      .number()
      .min(0, "Seguro DFI não pode ser negativo")
      .max(10)
      .default(0),
    extraMonthlyAmortization: z
      .number()
      .min(0, "Amortização extra não pode ser negativa")
      .max(10_000_000)
      .default(0),
    extraAmortizationMode: extraAmortizationModeSchema.default("reduce_term"),
  })
  .refine((data) => data.downPayment < data.propertyValue, {
    message: "A entrada deve ser menor que o valor do imóvel",
    path: ["downPayment"],
  });

export type RealEstateInputDTO = z.infer<typeof realEstateInputSchema>;

export const DEFAULT_REAL_ESTATE_INPUT: RealEstateInputDTO = {
  propertyValue: 500_000,
  downPayment: 100_000,
  termMonths: 360,
  annualInterestRate: 10.5,
  monthlyAdminFee: 25,
  mipAnnualRate: 0.35,
  dfiAnnualRate: 0.08,
  extraMonthlyAmortization: 0,
  extraAmortizationMode: "reduce_term",
};

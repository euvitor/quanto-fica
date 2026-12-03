import { z } from "zod";
import { realEstateInputSchema } from "@/application/schemas/real-estate.schema";
import type { RealEstateComparisonResult } from "@/domain/real-estate/types";
import type { SavedSimulationSummary } from "@/infra/db/schema";

export const simulationPayloadSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Informe um título com pelo menos 2 caracteres")
    .max(80, "Título muito longo"),
  input: realEstateInputSchema,
});

export function buildSimulationSummary(
  data: RealEstateComparisonResult,
): SavedSimulationSummary {
  return {
    financedAmount: data.financedAmount,
    cheaperSystem: data.comparison.cheaperSystem,
    totalSavings: data.comparison.totalSavings,
    sacTotalPaid: data.sac.totalPaid,
    priceTotalPaid: data.price.totalPaid,
    sacCetAnnual: data.sac.cetAnnualRate,
    priceCetAnnual: data.price.cetAnnualRate,
  };
}

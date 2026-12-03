import { z } from "zod";
import { consortiumInputSchema } from "@/application/schemas/consortium.schema";
import { realEstateInputSchema } from "@/application/schemas/real-estate.schema";
import { runConsortiumSimulation } from "@/application/use-cases/run-consortium";
import { runRealEstateSimulation } from "@/application/use-cases/run-simulation";
import type { ConsortiumSimulationResult } from "@/domain/consortium/types";
import type { RealEstateComparisonResult } from "@/domain/real-estate/types";
import type {
  ConsortiumSavedSummary,
  RealEstateSavedSummary,
  SavedSimulationInput,
  SavedSimulationProductId,
  SavedSimulationSummary,
} from "@/infra/db/schema";

const baseEnvelopeSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Informe um título com pelo menos 2 caracteres")
    .max(80, "Título muito longo"),
  productId: z
    .enum(["real-estate-financing", "real-estate-consortium"])
    .default("real-estate-financing"),
  input: z.unknown(),
});

export function buildRealEstateSummary(
  data: RealEstateComparisonResult,
): RealEstateSavedSummary {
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

export function buildConsortiumSummary(
  data: ConsortiumSimulationResult,
): ConsortiumSavedSummary {
  return {
    creditValue: data.creditValue,
    netCreditReceived: data.netCreditReceived,
    totalPaid: data.totalPaid,
    totalCostOverCredit: data.totalCostOverCredit,
    cetAnnualRate: data.cetAnnualRate,
    actualTermMonths: data.actualTermMonths,
  };
}

export type ParsedSimulationPayload =
  | {
      success: true;
      title: string;
      productId: SavedSimulationProductId;
      input: SavedSimulationInput;
      summary: SavedSimulationSummary;
    }
  | { success: false; error: string };

export function parseAndComputeSimulationPayload(
  rawBody: unknown,
): ParsedSimulationPayload {
  const envelope = baseEnvelopeSchema.safeParse(rawBody);
  if (!envelope.success) {
    return {
      success: false,
      error: envelope.error.issues[0]?.message ?? "Dados inválidos.",
    };
  }

  const { title, productId, input } = envelope.data;

  if (productId === "real-estate-consortium") {
    const parsedInput = consortiumInputSchema.safeParse(input);
    if (!parsedInput.success) {
      return {
        success: false,
        error:
          parsedInput.error.issues[0]?.message ??
          "Parâmetros do consórcio inválidos.",
      };
    }
    const sim = runConsortiumSimulation(parsedInput.data);
    if (!sim.success) {
      return { success: false, error: "Parâmetros do consórcio inválidos." };
    }
    return {
      success: true,
      title,
      productId,
      input: sim.input,
      summary: buildConsortiumSummary(sim.data),
    };
  }

  const parsedInput = realEstateInputSchema.safeParse(input);
  if (!parsedInput.success) {
    return {
      success: false,
      error:
        parsedInput.error.issues[0]?.message ??
        "Parâmetros de financiamento inválidos.",
    };
  }
  const sim = runRealEstateSimulation(parsedInput.data);
  if (!sim.success) {
    return { success: false, error: "Parâmetros de financiamento inválidos." };
  }
  return {
    success: true,
    title,
    productId,
    input: sim.input,
    summary: buildRealEstateSummary(sim.data),
  };
}

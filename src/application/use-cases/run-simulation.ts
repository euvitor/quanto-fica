import { realEstateComparator } from "@/domain/real-estate/compare";
import type { RealEstateComparisonResult } from "@/domain/real-estate/types";
import {
  type RealEstateInputDTO,
  realEstateInputSchema,
} from "../schemas/real-estate.schema";

export type SimulationRunResponse =
  | { success: true; data: RealEstateComparisonResult; input: RealEstateInputDTO }
  | { success: false; errors: Record<string, string> };

export function runRealEstateSimulation(rawInput: unknown): SimulationRunResponse {
  const parsed = realEstateInputSchema.safeParse(rawInput);

  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join(".") || "form";
      if (!errors[key]) {
        errors[key] = issue.message;
      }
    }
    return { success: false, errors };
  }

  const result = realEstateComparator.calculate(parsed.data);
  return { success: true, data: result, input: parsed.data };
}

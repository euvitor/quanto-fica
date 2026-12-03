import { consortiumCalculator } from "@/domain/consortium/calculator";
import type { ConsortiumSimulationResult } from "@/domain/consortium/types";
import {
  type ConsortiumInputDTO,
  consortiumInputSchema,
} from "../schemas/consortium.schema";

export type ConsortiumRunResponse =
  | {
      success: true;
      data: ConsortiumSimulationResult;
      input: ConsortiumInputDTO;
    }
  | { success: false; errors: Record<string, string> };

export function runConsortiumSimulation(
  rawInput: unknown,
): ConsortiumRunResponse {
  const parsed = consortiumInputSchema.safeParse(rawInput);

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

  const result = consortiumCalculator.calculate(parsed.data);
  return { success: true, data: result, input: parsed.data };
}

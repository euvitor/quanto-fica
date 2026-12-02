import { describe, expect, it } from "vitest";
import { DEFAULT_REAL_ESTATE_INPUT } from "@/application/schemas/real-estate.schema";
import {
  decodeSimulationFromSearchParams,
  encodeSimulationToSearchParams,
} from "../simulation-codec";

describe("simulation-codec", () => {
  it("round-trips a full simulation state through URLSearchParams", () => {
    const input = {
      ...DEFAULT_REAL_ESTATE_INPUT,
      propertyValue: 750_000,
      downPayment: 150_000,
      termMonths: 240,
      annualInterestRate: 9.8,
      extraMonthlyAmortization: 1_500,
      extraAmortizationMode: "reduce_installment" as const,
    };

    const params = encodeSimulationToSearchParams(input, true);
    const decoded = decodeSimulationFromSearchParams(params);

    expect(decoded.showFullDetails).toBe(true);
    expect(decoded.input).toEqual(input);
  });

  it("falls back safely to default input when URL params are invalid", () => {
    const decoded = decodeSimulationFromSearchParams({
      v: "100000",
      e: "200000", // invalid: downPayment > propertyValue
    });

    expect(decoded.input).toEqual(DEFAULT_REAL_ESTATE_INPUT);
    expect(decoded.showFullDetails).toBe(false);
  });
});

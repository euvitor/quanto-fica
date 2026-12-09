import { describe, expect, it } from "vitest";
import { DEFAULT_CONSORTIUM_INPUT } from "@/application/schemas/consortium.schema";
import { DEFAULT_REAL_ESTATE_INPUT } from "@/application/schemas/real-estate.schema";
import { parseAndComputeSimulationPayload } from "../simulation-payload";

describe("parseAndComputeSimulationPayload", () => {
  it("computes real-estate-financing summary deterministically from valid input", () => {
    const result = parseAndComputeSimulationPayload({
      title: "  Apartamento Centro  ",
      productId: "real-estate-financing",
      input: DEFAULT_REAL_ESTATE_INPUT,
    });

    expect(result.success).toBe(true);
    if (!result.success) return;

    expect(result.title).toBe("Apartamento Centro");
    expect(result.productId).toBe("real-estate-financing");
    expect("financedAmount" in result.summary).toBe(true);
    if ("financedAmount" in result.summary) {
      expect(result.summary.financedAmount).toBe(
        DEFAULT_REAL_ESTATE_INPUT.propertyValue -
          DEFAULT_REAL_ESTATE_INPUT.downPayment,
      );
      expect(result.summary.sacTotalPaid).toBeGreaterThan(0);
      expect(result.summary.priceTotalPaid).toBeGreaterThan(0);
    }
  });

  it("computes real-estate-consortium summary deterministically from valid input", () => {
    const result = parseAndComputeSimulationPayload({
      title: "Carta 400k",
      productId: "real-estate-consortium",
      input: DEFAULT_CONSORTIUM_INPUT,
    });

    expect(result.success).toBe(true);
    if (!result.success) return;

    expect(result.productId).toBe("real-estate-consortium");
    expect("creditValue" in result.summary).toBe(true);
    if ("creditValue" in result.summary) {
      expect(result.summary.creditValue).toBe(
        DEFAULT_CONSORTIUM_INPUT.creditValue,
      );
      expect(result.summary.totalPaid).toBeGreaterThan(0);
    }
  });

  it("rejects short title or unknown productId", () => {
    const shortTitle = parseAndComputeSimulationPayload({
      title: "A",
      productId: "real-estate-financing",
      input: DEFAULT_REAL_ESTATE_INPUT,
    });
    expect(shortTitle.success).toBe(false);

    const invalidProduct = parseAndComputeSimulationPayload({
      title: "Válido",
      productId: "crypto-loan",
      input: {},
    });
    expect(invalidProduct.success).toBe(false);
  });

  it("rejects invalid domain parameters (e.g. downPayment >= propertyValue)", () => {
    const invalidInput = parseAndComputeSimulationPayload({
      title: "Entrada Inválida",
      productId: "real-estate-financing",
      input: {
        ...DEFAULT_REAL_ESTATE_INPUT,
        downPayment: DEFAULT_REAL_ESTATE_INPUT.propertyValue,
      },
    });
    expect(invalidInput.success).toBe(false);
  });
});

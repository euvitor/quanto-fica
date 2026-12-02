import { describe, expect, it } from "vitest";
import { realEstateComparator } from "@/domain/real-estate/compare";
import { formatSimulationSummaryText } from "../summary-formatter";

describe("formatSimulationSummaryText", () => {
  it("formats a clean WhatsApp-ready summary with SAC, PRICE, savings, and link", () => {
    const result = realEstateComparator.calculate({
      propertyValue: 500_000,
      downPayment: 100_000,
      termMonths: 360,
      annualInterestRate: 10.5,
      monthlyAdminFee: 25,
      mipAnnualRate: 0.35,
      dfiAnnualRate: 0.08,
      extraMonthlyAmortization: 0,
      extraAmortizationMode: "reduce_term",
    });

    const text = formatSimulationSummaryText(
      result,
      "https://quantofica.app/?v=500000",
    );

    expect(text).toContain("Quanto Fica");
    expect(text).toContain("SAC");
    expect(text).toContain("PRICE");
    expect(text).toContain("Economia total na tabela *SAC*");
    expect(text).toContain("https://quantofica.app/?v=500000");
  });
});

import { describe, expect, it } from "vitest";
import { consortiumCalculator } from "../calculator";
import type { ConsortiumInput } from "../types";

const baseInput: ConsortiumInput = {
  creditValue: 300_000,
  termMonths: 180,
  adminFeePercent: 18,
  reserveFundPercent: 2,
  annualIndexRate: 0,
  lifeInsuranceMonthlyPercent: 0,
  bidType: "none",
  bidPercent: 0,
  bidMonth: 12,
  bidEffect: "reduce_installment",
};

describe("ConsortiumCalculator", () => {
  it("calculates base consortium installments and totals accurately without INCC", () => {
    const result = consortiumCalculator.calculate(baseInput);

    // 300k + 18% (54k) + 2% (6k) = 360k / 180 = 2.000/mês
    expect(result.firstInstallment).toBe(2_000);
    expect(result.lastInstallment).toBe(2_000);
    expect(result.totalPaid).toBe(360_000);
    expect(result.totalAdminFee).toBeCloseTo(54_000, 1);
    expect(result.totalReserveFund).toBeCloseTo(6_000, -1);
    expect(result.totalCostOverCredit).toBeCloseTo(60_000, -1);
    expect(result.netCreditReceived).toBe(300_000);
    expect(result.schedule.at(-1)?.closingBalance).toBe(0);
  });

  it("applies annual INCC adjustment every 12 months", () => {
    const result = consortiumCalculator.calculate({
      ...baseInput,
      annualIndexRate: 5,
    });

    expect(result.schedule[0].totalInstallment).toBe(2_000);
    // Mês 13 sofre reajuste de 5% -> 2.100
    expect(result.schedule[12].totalInstallment).toBeCloseTo(2_100, 1);
    expect(result.totalPaid).toBeGreaterThan(360_000);
    expect(result.schedule.at(-1)?.closingBalance).toBe(0);
  });

  it("reduces remaining term when own_resources bid is used with reduce_term", () => {
    const result = consortiumCalculator.calculate({
      ...baseInput,
      bidType: "own_resources",
      bidPercent: 30,
      bidMonth: 6,
      bidEffect: "reduce_term",
    });

    expect(result.ownBidPaid).toBe(90_000);
    expect(result.netCreditReceived).toBe(300_000);
    expect(result.monthsSaved).toBe(45);
    expect(result.actualTermMonths).toBe(135);
    expect(result.schedule.at(-1)?.closingBalance).toBe(0);
  });

  it("reduces netCreditReceived when embedded bid is used", () => {
    const result = consortiumCalculator.calculate({
      ...baseInput,
      bidType: "embedded",
      bidPercent: 25,
      bidMonth: 10,
      bidEffect: "reduce_installment",
    });

    expect(result.ownBidPaid).toBe(0);
    expect(result.embeddedBidDiscount).toBe(75_000);
    expect(result.netCreditReceived).toBe(225_000);
    expect(result.schedule[10].totalInstallment).toBeLessThan(2_000);
    expect(result.schedule.at(-1)?.closingBalance).toBe(0);
  });
});

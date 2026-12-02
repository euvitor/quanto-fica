import { describe, expect, it } from "vitest";
import { runRealEstateSimulation } from "@/application/use-cases/run-simulation";
import { realEstateComparator } from "../compare";
import type { RealEstateFinancingInput } from "../types";

const baseInput: RealEstateFinancingInput = {
  propertyValue: 500_000,
  downPayment: 100_000,
  termMonths: 360,
  annualInterestRate: 10.5,
  monthlyAdminFee: 0,
  mipAnnualRate: 0,
  dfiAnnualRate: 0,
  extraMonthlyAmortization: 0,
  extraAmortizationMode: "reduce_term",
};

describe("RealEstateComparator (SAC vs PRICE)", () => {
  it("calculates SAC vs PRICE accurately and zeroes closing balance", () => {
    const result = realEstateComparator.calculate(baseInput);

    expect(result.financedAmount).toBe(400_000);
    expect(result.sac.actualTermMonths).toBe(360);
    expect(result.price.actualTermMonths).toBe(360);

    // Saldo final deve zerar exatamente
    expect(result.sac.schedule.at(-1)?.closingBalance).toBe(0);
    expect(result.price.schedule.at(-1)?.closingBalance).toBe(0);

    // Soma das amortizações deve fechar o valor financiado
    expect(result.sac.totalAmortized).toBeCloseTo(400_000, 1);
    expect(result.price.totalAmortized).toBeCloseTo(400_000, 1);

    // SAC começa mais caro que PRICE, mas termina mais barato e custa menos no total
    expect(result.sac.firstInstallment).toBeGreaterThan(result.price.firstInstallment);
    expect(result.sac.lastInstallment).toBeLessThan(result.price.lastInstallment);
    expect(result.sac.totalPaid).toBeLessThan(result.price.totalPaid);
    expect(result.comparison.cheaperSystem).toBe("SAC");
    expect(result.comparison.crossoverMonth).not.toBeNull();
  });

  it("keeps PRICE regular installments constant when there are no variable fees", () => {
    const result = realEstateComparator.calculate(baseInput);
    const first = result.price.schedule[0].totalInstallment;
    const mid = result.price.schedule[179].totalInstallment;
    const secondToLast = result.price.schedule[358].totalInstallment;

    expect(mid).toBeCloseTo(first, 2);
    expect(secondToLast).toBeCloseTo(first, 2);
  });

  it("reflects hidden fees (MIP, DFI, Admin) in CET above nominal/effective interest rate", () => {
    const withFees = realEstateComparator.calculate({
      ...baseInput,
      monthlyAdminFee: 35,
      mipAnnualRate: 0.4,
      dfiAnnualRate: 0.1,
    });

    expect(withFees.sac.totalInsuranceAndFees).toBeGreaterThan(0);
    expect(withFees.sac.cetAnnualRate).toBeGreaterThan(baseInput.annualInterestRate);
    expect(withFees.price.cetAnnualRate).toBeGreaterThan(baseInput.annualInterestRate);
  });

  it("reduces term when extraMonthlyAmortization is used in reduce_term mode", () => {
    const result = realEstateComparator.calculate({
      ...baseInput,
      extraMonthlyAmortization: 1_000,
      extraAmortizationMode: "reduce_term",
    });

    expect(result.sac.actualTermMonths).toBeLessThan(360);
    expect(result.sac.monthsSaved).toBeGreaterThan(50);
    expect(result.price.actualTermMonths).toBeLessThan(360);
    expect(result.price.monthsSaved).toBeGreaterThan(50);
    expect(result.sac.schedule.at(-1)?.closingBalance).toBe(0);
    expect(result.price.schedule.at(-1)?.closingBalance).toBe(0);
  });

  it("reduces future installments while keeping term when extraAmortizationMode is reduce_installment", () => {
    const result = realEstateComparator.calculate({
      ...baseInput,
      extraMonthlyAmortization: 1_000,
      extraAmortizationMode: "reduce_installment",
    });

    const withoutExtra = realEstateComparator.calculate(baseInput);

    expect(result.price.schedule[12].totalInstallment).toBeLessThan(
      withoutExtra.price.schedule[12].totalInstallment,
    );
    expect(result.sac.schedule.at(-1)?.closingBalance).toBe(0);
    expect(result.price.schedule.at(-1)?.closingBalance).toBe(0);
  });

  it("handles 0% interest rate without division by zero", () => {
    const result = realEstateComparator.calculate({
      ...baseInput,
      annualInterestRate: 0,
      termMonths: 100,
    });

    expect(result.sac.totalInterest).toBe(0);
    expect(result.price.totalInterest).toBe(0);
    expect(result.sac.cetAnnualRate).toBe(0);
    expect(result.price.firstInstallment).toBe(4_000);
    expect(result.comparison.cheaperSystem).toBe("EQUAL");
  });
});

describe("runRealEstateSimulation (Zod boundary)", () => {
  it("rejects downPayment >= propertyValue", () => {
    const res = runRealEstateSimulation({
      ...baseInput,
      downPayment: 500_000,
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.errors.downPayment).toBeDefined();
    }
  });

  it("returns valid simulation for valid input", () => {
    const res = runRealEstateSimulation(baseInput);
    expect(res.success).toBe(true);
  });
});

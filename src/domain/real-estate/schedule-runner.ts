import {
  Decimal,
  annualPercentToMonthlyDecimal,
  d,
  roundCents,
  toCentsNumber,
} from "../shared/money";
import type { AmortizationSystem } from "../shared/types";
import { calculateAnnualCET } from "./cet";
import type {
  InstallmentRow,
  RealEstateFinancingInput,
  SystemSimulationResult,
} from "./types";

function computePriceInstallment(
  balance: Decimal,
  monthlyRate: Decimal,
  remainingMonths: number,
): Decimal {
  if (remainingMonths <= 0) {
    return d(0);
  }
  if (monthlyRate.lte(0)) {
    return balance.div(remainingMonths);
  }
  const factor = d(1).plus(monthlyRate).pow(remainingMonths);
  return balance.times(monthlyRate.times(factor)).div(factor.minus(1));
}

/**
 * Executa a simulação mês a mês parametrizada pelo sistema de amortização (SAC ou PRICE).
 * Centraliza o loop para evitar duplicação de regras de seguros, taxas e amortização extra.
 */
export function runAmortizationSchedule(
  system: AmortizationSystem,
  input: RealEstateFinancingInput,
): SystemSimulationResult {
  const financedAmount = d(input.propertyValue).minus(d(input.downPayment));
  const monthlyRate = annualPercentToMonthlyDecimal(input.annualInterestRate);
  const mipMonthlyRate = d(input.mipAnnualRate).div(100).div(12);
  const dfiMonthlyAmount = roundCents(
    d(input.propertyValue).times(d(input.dfiAnnualRate).div(100).div(12)),
  );
  const adminFee = roundCents(d(input.monthlyAdminFee));
  const configuredExtra = roundCents(d(input.extraMonthlyAmortization));

  const fixedSacAmortization = financedAmount.div(input.termMonths);
  const fixedPriceInstallment = computePriceInstallment(
    financedAmount,
    monthlyRate,
    input.termMonths,
  );

  const schedule: InstallmentRow[] = [];
  const monthlyOutflows: Decimal[] = [];

  let balance = financedAmount;
  let totalPaid = d(0);
  let totalAmortized = d(0);
  let totalInterest = d(0);
  let totalInsuranceAndFees = d(0);

  for (let month = 1; month <= input.termMonths && balance.gt(0); month++) {
    const remainingMonths = input.termMonths - month + 1;
    const openingBalance = roundCents(balance);

    const interest = roundCents(openingBalance.times(monthlyRate));
    const mipInsurance = roundCents(openingBalance.times(mipMonthlyRate));
    const dfiInsurance = dfiMonthlyAmount;

    let rawAmortization: Decimal;
    if (system === "SAC") {
      rawAmortization =
        input.extraAmortizationMode === "reduce_installment"
          ? openingBalance.div(remainingMonths)
          : fixedSacAmortization;
    } else {
      const targetPmt =
        input.extraAmortizationMode === "reduce_installment"
          ? computePriceInstallment(openingBalance, monthlyRate, remainingMonths)
          : fixedPriceInstallment;
      rawAmortization = targetPmt.minus(interest);
    }

    let regularAmortization = roundCents(
      Decimal.max(0, Decimal.min(openingBalance, rawAmortization)),
    );

    // Ajuste final na última parcela para zerar resquício de arredondamento
    if (remainingMonths === 1 && regularAmortization.lt(openingBalance)) {
      regularAmortization = openingBalance;
    }

    const balanceAfterRegular = openingBalance.minus(regularAmortization);
    const extraAmortization = roundCents(
      Decimal.min(balanceAfterRegular, configuredExtra),
    );
    const closingBalance = roundCents(
      balanceAfterRegular.minus(extraAmortization),
    );

    const totalInstallment = roundCents(
      regularAmortization
        .plus(interest)
        .plus(mipInsurance)
        .plus(dfiInsurance)
        .plus(adminFee),
    );
    const totalOutflow = roundCents(totalInstallment.plus(extraAmortization));

    schedule.push({
      month,
      openingBalance: toCentsNumber(openingBalance),
      amortization: toCentsNumber(regularAmortization),
      extraAmortization: toCentsNumber(extraAmortization),
      interest: toCentsNumber(interest),
      mipInsurance: toCentsNumber(mipInsurance),
      dfiInsurance: toCentsNumber(dfiInsurance),
      adminFee: toCentsNumber(adminFee),
      totalInstallment: toCentsNumber(totalInstallment),
      totalOutflow: toCentsNumber(totalOutflow),
      closingBalance: toCentsNumber(closingBalance),
    });

    monthlyOutflows.push(totalOutflow);
    totalPaid = totalPaid.plus(totalOutflow);
    totalAmortized = totalAmortized
      .plus(regularAmortization)
      .plus(extraAmortization);
    totalInterest = totalInterest.plus(interest);
    totalInsuranceAndFees = totalInsuranceAndFees
      .plus(mipInsurance)
      .plus(dfiInsurance)
      .plus(adminFee);

    balance = closingBalance;
  }

  const actualTermMonths = schedule.length;
  const firstInstallment = schedule[0]?.totalInstallment ?? 0;
  const lastInstallment = schedule[actualTermMonths - 1]?.totalInstallment ?? 0;

  return {
    system,
    financedAmount: toCentsNumber(financedAmount),
    effectiveMonthlyRate: monthlyRate
      .times(100)
      .toDecimalPlaces(4, Decimal.ROUND_HALF_UP)
      .toNumber(),
    cetAnnualRate: calculateAnnualCET(financedAmount, monthlyOutflows),
    firstInstallment,
    lastInstallment,
    totalPaid: toCentsNumber(totalPaid),
    totalAmortized: toCentsNumber(totalAmortized),
    totalInterest: toCentsNumber(totalInterest),
    totalInsuranceAndFees: toCentsNumber(totalInsuranceAndFees),
    actualTermMonths,
    monthsSaved: Math.max(0, input.termMonths - actualTermMonths),
    schedule,
  };
}

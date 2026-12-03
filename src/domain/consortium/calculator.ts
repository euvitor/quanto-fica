import { calculateAnnualCET } from "../shared/cet";
import { Decimal, d, roundCents, toCentsNumber } from "../shared/money";
import type { FinancialProductCalculator } from "../shared/types";
import type {
  ConsortiumInput,
  ConsortiumRow,
  ConsortiumSimulationResult,
} from "./types";

export class ConsortiumCalculator
  implements FinancialProductCalculator<ConsortiumInput, ConsortiumSimulationResult>
{
  readonly productId = "real-estate-consortium";

  calculate(input: ConsortiumInput): ConsortiumSimulationResult {
    const adminRatio = d(input.adminFeePercent).div(100);
    const reserveRatio = d(input.reserveFundPercent).div(100);
    const totalRatio = d(1).plus(adminRatio).plus(reserveRatio);
    const insuranceMonthlyRatio = d(input.lifeInsuranceMonthlyPercent).div(100);
    const annualIndexFactor = d(1).plus(d(input.annualIndexRate).div(100));

    let currentCredit = d(input.creditValue);
    let balance = currentCredit.times(totalRatio);
    let baseMonthlyCore = balance.div(input.termMonths);

    let netCreditReceived = currentCredit;
    let embeddedBidDiscount = d(0);
    let ownBidPaid = d(0);

    let totalPaid = d(0);
    let totalCommonFund = d(0);
    let totalAdminFee = d(0);
    let totalReserveFund = d(0);
    let totalLifeInsurance = d(0);

    const schedule: ConsortiumRow[] = [];
    const monthlyOutflows: Decimal[] = [];

    for (let month = 1; month <= input.termMonths && balance.gt(0); month++) {
      // Correção anual pelo INCC/IPCA no aniversário do plano (a cada 12 meses)
      if (month > 1 && (month - 1) % 12 === 0 && input.annualIndexRate > 0) {
        currentCredit = currentCredit.times(annualIndexFactor);
        balance = balance.times(annualIndexFactor);
        baseMonthlyCore = baseMonthlyCore.times(annualIndexFactor);
      }

      const remainingMonths = input.termMonths - month + 1;
      const openingBalance = roundCents(balance);

      let rawCore =
        input.bidEffect === "reduce_installment"
          ? openingBalance.div(remainingMonths)
          : baseMonthlyCore;

      rawCore = roundCents(Decimal.min(openingBalance, rawCore));

      // Ajuste de centavos na última parcela
      if (remainingMonths === 1 && rawCore.lt(openingBalance)) {
        rawCore = openingBalance;
      }

      const adminFee = roundCents(rawCore.times(adminRatio).div(totalRatio));
      const reserveFund = roundCents(
        rawCore.times(reserveRatio).div(totalRatio),
      );
      const commonFund = roundCents(
        rawCore.minus(adminFee).minus(reserveFund),
      );
      const lifeInsurance = roundCents(
        openingBalance.times(insuranceMonthlyRatio),
      );

      let balanceAfterCore = openingBalance.minus(rawCore);
      let bidOutflow = d(0);

      // Aplicação de lance no mês especificado
      if (
        input.bidType !== "none" &&
        input.bidPercent > 0 &&
        month === input.bidMonth &&
        balanceAfterCore.gt(0)
      ) {
        const bidTarget = roundCents(
          currentCredit.times(d(input.bidPercent).div(100)),
        );
        const appliedBid = roundCents(Decimal.min(balanceAfterCore, bidTarget));

        if (input.bidType === "own_resources") {
          bidOutflow = appliedBid;
          ownBidPaid = appliedBid;
          netCreditReceived = roundCents(currentCredit);
        } else {
          // Lance embutido é descontado da própria carta de crédito
          embeddedBidDiscount = appliedBid;
          netCreditReceived = roundCents(
            Decimal.max(0, currentCredit.minus(appliedBid)),
          );
        }

        balanceAfterCore = roundCents(balanceAfterCore.minus(appliedBid));
      }

      const totalInstallment = roundCents(rawCore.plus(lifeInsurance));
      const totalOutflow = roundCents(totalInstallment.plus(bidOutflow));

      schedule.push({
        month,
        creditReference: toCentsNumber(currentCredit),
        openingBalance: toCentsNumber(openingBalance),
        commonFund: toCentsNumber(commonFund),
        adminFee: toCentsNumber(adminFee),
        reserveFund: toCentsNumber(reserveFund),
        lifeInsurance: toCentsNumber(lifeInsurance),
        bidOutflow: toCentsNumber(bidOutflow),
        totalInstallment: toCentsNumber(totalInstallment),
        totalOutflow: toCentsNumber(totalOutflow),
        closingBalance: toCentsNumber(balanceAfterCore),
      });

      monthlyOutflows.push(totalOutflow);
      totalPaid = totalPaid.plus(totalOutflow);
      totalCommonFund = totalCommonFund.plus(commonFund);
      totalAdminFee = totalAdminFee.plus(adminFee);
      totalReserveFund = totalReserveFund.plus(reserveFund);
      totalLifeInsurance = totalLifeInsurance.plus(lifeInsurance);

      balance = balanceAfterCore;
    }

    const actualTermMonths = schedule.length;
    const firstInstallment = schedule[0]?.totalInstallment ?? 0;
    const lastInstallment =
      schedule[actualTermMonths - 1]?.totalInstallment ?? 0;

    const totalCostOverCredit = roundCents(
      totalAdminFee.plus(totalReserveFund).plus(totalLifeInsurance),
    );

    return {
      creditValue: input.creditValue,
      netCreditReceived: toCentsNumber(netCreditReceived),
      embeddedBidDiscount: toCentsNumber(embeddedBidDiscount),
      ownBidPaid: toCentsNumber(ownBidPaid),
      firstInstallment,
      lastInstallment,
      totalPaid: toCentsNumber(totalPaid),
      totalCommonFund: toCentsNumber(totalCommonFund),
      totalAdminFee: toCentsNumber(totalAdminFee),
      totalReserveFund: toCentsNumber(totalReserveFund),
      totalLifeInsurance: toCentsNumber(totalLifeInsurance),
      totalCostOverCredit: toCentsNumber(totalCostOverCredit),
      cetAnnualRate: calculateAnnualCET(netCreditReceived, monthlyOutflows),
      actualTermMonths,
      monthsSaved: Math.max(0, input.termMonths - actualTermMonths),
      schedule,
    };
  }
}

export const consortiumCalculator = new ConsortiumCalculator();

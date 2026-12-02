import { d, toCentsNumber } from "../shared/money";
import type { FinancialProductCalculator } from "../shared/types";
import { runAmortizationSchedule } from "./schedule-runner";
import type {
  RealEstateComparisonResult,
  RealEstateFinancingInput,
} from "./types";

export class RealEstateComparator
  implements
    FinancialProductCalculator<
      RealEstateFinancingInput,
      RealEstateComparisonResult
    >
{
  readonly productId = "real-estate-financing";

  calculate(input: RealEstateFinancingInput): RealEstateComparisonResult {
    const sac = runAmortizationSchedule("SAC", input);
    const price = runAmortizationSchedule("PRICE", input);

    const totalDiff = d(price.totalPaid).minus(d(sac.totalPaid));
    const absSavings = toCentsNumber(totalDiff.abs());

    let cheaperSystem: "SAC" | "PRICE" | "EQUAL" = "EQUAL";
    if (totalDiff.gt(0)) {
      cheaperSystem = "SAC";
    } else if (totalDiff.lt(0)) {
      cheaperSystem = "PRICE";
    }

    const interestSavings = toCentsNumber(
      d(price.totalInterest).minus(d(sac.totalInterest)).abs(),
    );
    const firstInstallmentDiff = toCentsNumber(
      d(sac.firstInstallment).minus(d(price.firstInstallment)),
    );

    const minMonths = Math.min(sac.schedule.length, price.schedule.length);
    let crossoverMonth: number | null = null;
    for (let i = 0; i < minMonths; i++) {
      if (sac.schedule[i].totalInstallment <= price.schedule[i].totalInstallment) {
        crossoverMonth = sac.schedule[i].month;
        break;
      }
    }

    return {
      propertyValue: input.propertyValue,
      downPayment: input.downPayment,
      financedAmount: sac.financedAmount,
      sac,
      price,
      comparison: {
        cheaperSystem,
        totalSavings: absSavings,
        interestSavings,
        firstInstallmentDiff,
        crossoverMonth,
      },
    };
  }
}

export const realEstateComparator = new RealEstateComparator();

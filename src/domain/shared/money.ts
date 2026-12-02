import Decimal from "decimal.js";

Decimal.set({
  precision: 20,
  rounding: Decimal.ROUND_HALF_UP,
});

export { Decimal };

export type DecimalInput = Decimal.Value;

/** Creates a Decimal instance with the global financial precision config. */
export function d(value: DecimalInput): Decimal {
  return new Decimal(value);
}

/** Rounds a Decimal to 2 decimal places using ROUND_HALF_UP. */
export function roundCents(value: Decimal): Decimal {
  return value.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
}

/** Converts a Decimal to a 2-decimal-place JS number for serialization/UI. */
export function toCentsNumber(value: Decimal): number {
  return roundCents(value).toNumber();
}

/**
 * Converts an effective annual interest rate (percentage, e.g. 10.5 for 10.5% a.a.)
 * into an equivalent monthly decimal rate (e.g. 0.008355...).
 */
export function annualPercentToMonthlyDecimal(annualPercent: number): Decimal {
  if (annualPercent <= 0) {
    return d(0);
  }
  const annualFactor = d(1).plus(d(annualPercent).div(100));
  return annualFactor.pow(d(1).div(12)).minus(1);
}

/**
 * Converts a monthly decimal rate into an effective annual percentage.
 */
export function monthlyDecimalToAnnualPercent(monthlyRate: Decimal): number {
  if (monthlyRate.lte(0)) {
    return 0;
  }
  return d(1).plus(monthlyRate).pow(12).minus(1).times(100).toDecimalPlaces(2).toNumber();
}

const brlFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatBRL(value: number): string {
  return brlFormatter.format(value);
}

export function formatPercent(value: number, fractionDigits = 2): string {
  return `${value.toLocaleString("pt-BR", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  })}%`;
}

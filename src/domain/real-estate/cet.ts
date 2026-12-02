import { Decimal, d, monthlyDecimalToAnnualPercent } from "../shared/money";

/**
 * Calcula o Custo Efetivo Total (CET) anual em % usando a Taxa Interna de Retorno (TIR)
 * dos desembolsos mensais reais em relação ao valor líquido financiado.
 *
 * Usa Newton-Raphson com fallback para bissecção caso a derivada seja instável.
 */
export function calculateAnnualCET(
  financedAmount: Decimal,
  monthlyOutflows: Decimal[],
): number {
  if (financedAmount.lte(0) || monthlyOutflows.length === 0) {
    return 0;
  }

  const totalOutflow = monthlyOutflows.reduce((acc, val) => acc.plus(val), d(0));
  if (totalOutflow.lte(financedAmount)) {
    return 0;
  }

  const target = financedAmount.toNumber();
  const flows = monthlyOutflows.map((f) => f.toNumber());

  const npvAndDerivative = (rate: number): { npv: number; deriv: number } => {
    let npv = -target;
    let deriv = 0;
    for (let t = 1; t <= flows.length; t++) {
      const discount = Math.pow(1 + rate, t);
      npv += flows[t - 1] / discount;
      deriv -= (t * flows[t - 1]) / (discount * (1 + rate));
    }
    return { npv, deriv };
  };

  // Tentativa inicial com Newton-Raphson (taxa mensal típica ~ 0.008)
  let rate = 0.008;
  for (let iter = 0; iter < 50; iter++) {
    const { npv, deriv } = npvAndDerivative(rate);
    if (Math.abs(npv) < 1e-7) {
      return monthlyDecimalToAnnualPercent(d(rate));
    }
    if (Math.abs(deriv) < 1e-12) {
      break;
    }
    const nextRate = rate - npv / deriv;
    if (!Number.isFinite(nextRate) || nextRate <= -0.99 || nextRate > 1) {
      break;
    }
    if (Math.abs(nextRate - rate) < 1e-10) {
      return monthlyDecimalToAnnualPercent(d(nextRate));
    }
    rate = nextRate;
  }

  // Fallback seguro por bissecção entre 0% e 20% ao mês
  let low = 0;
  let high = 0.2;
  for (let iter = 0; iter < 80; iter++) {
    const mid = (low + high) / 2;
    const { npv } = npvAndDerivative(mid);
    if (Math.abs(npv) < 1e-7) {
      return monthlyDecimalToAnnualPercent(d(mid));
    }
    if (npv > 0) {
      low = mid;
    } else {
      high = mid;
    }
  }

  return monthlyDecimalToAnnualPercent(d((low + high) / 2));
}

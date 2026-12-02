import type { AmortizationSystem, ExtraAmortizationMode } from "../shared/types";

export interface RealEstateFinancingInput {
  /** Valor total do imóvel em BRL */
  propertyValue: number;
  /** Valor da entrada em BRL */
  downPayment: number;
  /** Prazo contratado em meses */
  termMonths: number;
  /** Taxa de juros efetiva anual (%) */
  annualInterestRate: number;
  /** Taxa de administração mensal em BRL */
  monthlyAdminFee: number;
  /** Seguro MIP anual (% sobre saldo devedor) */
  mipAnnualRate: number;
  /** Seguro DFI anual (% sobre valor do imóvel) */
  dfiAnnualRate: number;
  /** Amortização extraordinária mensal recorrente em BRL */
  extraMonthlyAmortization: number;
  /** Estratégia da amortização extra: reduzir prazo ou reduzir parcela */
  extraAmortizationMode: ExtraAmortizationMode;
}

export interface InstallmentRow {
  month: number;
  openingBalance: number;
  amortization: number;
  extraAmortization: number;
  interest: number;
  mipInsurance: number;
  dfiInsurance: number;
  adminFee: number;
  /** Parcela regular (amortização + juros + seguros + taxa adm) */
  totalInstallment: number;
  /** Desembolso total no mês (parcela regular + amortização extra) */
  totalOutflow: number;
  closingBalance: number;
}

export interface SystemSimulationResult {
  system: AmortizationSystem;
  financedAmount: number;
  /** Taxa mensal equivalente em % */
  effectiveMonthlyRate: number;
  /** Custo Efetivo Total anual em % (inclui juros, seguros e taxa adm) */
  cetAnnualRate: number;
  firstInstallment: number;
  lastInstallment: number;
  totalPaid: number;
  totalAmortized: number;
  totalInterest: number;
  totalInsuranceAndFees: number;
  actualTermMonths: number;
  monthsSaved: number;
  schedule: InstallmentRow[];
}

export interface RealEstateComparisonResult {
  propertyValue: number;
  downPayment: number;
  financedAmount: number;
  sac: SystemSimulationResult;
  price: SystemSimulationResult;
  comparison: {
    cheaperSystem: AmortizationSystem | "EQUAL";
    totalSavings: number;
    interestSavings: number;
    firstInstallmentDiff: number;
    /** Primeiro mês em que a parcela regular do SAC fica <= à da PRICE */
    crossoverMonth: number | null;
  };
}

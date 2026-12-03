export type ConsortiumBidType = "none" | "own_resources" | "embedded";
export type ConsortiumBidEffect = "reduce_term" | "reduce_installment";

export interface ConsortiumInput {
  /** Valor nominal da carta de crédito em BRL */
  creditValue: number;
  /** Prazo do grupo em meses */
  termMonths: number;
  /** Taxa de administração total do contrato (%) */
  adminFeePercent: number;
  /** Fundo de reserva total do contrato (%) */
  reserveFundPercent: number;
  /** Reajuste anual estimado (INCC/IPCA em % a.a.) */
  annualIndexRate: number;
  /** Seguro prestamista mensal (% sobre saldo devedor) */
  lifeInsuranceMonthlyPercent: number;
  /** Modalidade de lance */
  bidType: ConsortiumBidType;
  /** Percentual do lance sobre a carta (%) */
  bidPercent: number;
  /** Mês previsto da contemplação por lance */
  bidMonth: number;
  /** Efeito do lance nas parcelas restantes */
  bidEffect: ConsortiumBidEffect;
}

export interface ConsortiumRow {
  month: number;
  creditReference: number;
  openingBalance: number;
  commonFund: number;
  adminFee: number;
  reserveFund: number;
  lifeInsurance: number;
  bidOutflow: number;
  /** Parcela regular do mês (fundo comum + taxa adm + fundo reserva + seguro) */
  totalInstallment: number;
  /** Desembolso total no mês (parcela regular + eventual lance com recurso próprio) */
  totalOutflow: number;
  closingBalance: number;
}

export interface ConsortiumSimulationResult {
  creditValue: number;
  netCreditReceived: number;
  embeddedBidDiscount: number;
  ownBidPaid: number;
  firstInstallment: number;
  lastInstallment: number;
  totalPaid: number;
  totalCommonFund: number;
  totalAdminFee: number;
  totalReserveFund: number;
  totalLifeInsurance: number;
  /** Soma de taxas + fundo de reserva + seguro */
  totalCostOverCredit: number;
  /** Custo efetivo total anual aproximado (%) */
  cetAnnualRate: number;
  actualTermMonths: number;
  monthsSaved: number;
  schedule: ConsortiumRow[];
}

import type { ConsortiumSimulationResult } from "@/domain/consortium/types";
import type { RealEstateComparisonResult } from "@/domain/real-estate/types";
import { formatBRL, formatPercent } from "@/domain/shared/money";

/**
 * Gera um resumo formatado em texto limpo (ideal para WhatsApp / mensagens)
 * com os principais números do comparativo SAC vs. PRICE.
 */
export function formatSimulationSummaryText(
  result: RealEstateComparisonResult,
  shareUrl?: string,
): string {
  const { sac, price, comparison } = result;
  const termYears = Math.round(sac.schedule.length / 12);
  const lines = [
    "*Quanto Fica — Comparativo SAC × PRICE*",
    `Imóvel: ${formatBRL(result.propertyValue)} | Entrada: ${formatBRL(result.downPayment)}`,
    `Financiado: ${formatBRL(result.financedAmount)} (${termYears > 0 ? `${termYears} anos` : `${sac.actualTermMonths} meses`})`,
    "",
    `*SAC:* 1ª parcela ${formatBRL(sac.firstInstallment)} → última ${formatBRL(sac.lastInstallment)}`,
    `Total pago: ${formatBRL(sac.totalPaid)} (CET ${formatPercent(sac.cetAnnualRate)} a.a.)`,
    "",
    `*PRICE:* parcela ${formatBRL(price.firstInstallment)}`,
    `Total pago: ${formatBRL(price.totalPaid)} (CET ${formatPercent(price.cetAnnualRate)} a.a.)`,
  ];

  if (comparison.cheaperSystem !== "EQUAL") {
    lines.push(
      "",
      `Economia total na tabela *${comparison.cheaperSystem}*: ${formatBRL(comparison.totalSavings)}`,
    );
  }

  if (shareUrl) {
    lines.push("", `Ver simulação completa: ${shareUrl}`);
  }

  return lines.join("\n");
}

export function formatConsortiumSummaryText(
  result: ConsortiumSimulationResult,
  shareUrl?: string,
): string {
  const lines = [
    "*Quanto Fica — Simulação de Consórcio*",
    `Carta de crédito: ${formatBRL(result.creditValue)}`,
    `Crédito líquido: ${formatBRL(result.netCreditReceived)} (${result.actualTermMonths} meses)`,
    "",
    `1ª parcela: ${formatBRL(result.firstInstallment)} → última: ${formatBRL(result.lastInstallment)}`,
    `Total pago: ${formatBRL(result.totalPaid)}`,
    `Total em taxas + seguro: ${formatBRL(result.totalCostOverCredit)} (CET ~${formatPercent(result.cetAnnualRate)} a.a.)`,
  ];

  if (shareUrl) {
    lines.push("", `Ver simulação completa: ${shareUrl}`);
  }

  return lines.join("\n");
}

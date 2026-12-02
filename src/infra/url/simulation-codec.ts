import {
  DEFAULT_REAL_ESTATE_INPUT,
  type RealEstateInputDTO,
  realEstateInputSchema,
} from "@/application/schemas/real-estate.schema";

export interface DecodedSimulationState {
  input: RealEstateInputDTO;
  showFullDetails: boolean;
}

/**
 * Serializa os parâmetros da simulação em query string compacta e legível para URL compartilhável.
 */
export function encodeSimulationToSearchParams(
  input: RealEstateInputDTO,
  showFullDetails: boolean,
): URLSearchParams {
  const params = new URLSearchParams();
  params.set("v", String(input.propertyValue));
  params.set("e", String(input.downPayment));
  params.set("p", String(input.termMonths));
  params.set("j", String(input.annualInterestRate));

  if (showFullDetails) {
    params.set("full", "1");
    params.set("adm", String(input.monthlyAdminFee));
    params.set("mip", String(input.mipAnnualRate));
    params.set("dfi", String(input.dfiAnnualRate));
    if (input.extraMonthlyAmortization > 0) {
      params.set("extra", String(input.extraMonthlyAmortization));
      params.set("mode", input.extraAmortizationMode);
    }
  }

  return params;
}

/**
 * Decodifica query params da URL validando com Zod.
 * Em caso de parâmetros ausentes ou inválidos, retorna o estado padrão com segurança.
 */
export function decodeSimulationFromSearchParams(
  rawParams: Record<string, string | string[] | undefined> | URLSearchParams,
): DecodedSimulationState {
  const getParam = (key: string): string | undefined => {
    if (rawParams instanceof URLSearchParams) {
      return rawParams.get(key) ?? undefined;
    }
    const val = rawParams[key];
    return Array.isArray(val) ? val[0] : val;
  };

  const toNumber = (key: string, fallback: number): number => {
    const raw = getParam(key);
    if (raw === undefined || raw === "") return fallback;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : fallback;
  };

  const showFullDetails = getParam("full") === "1";

  const candidate = {
    propertyValue: toNumber("v", DEFAULT_REAL_ESTATE_INPUT.propertyValue),
    downPayment: toNumber("e", DEFAULT_REAL_ESTATE_INPUT.downPayment),
    termMonths: toNumber("p", DEFAULT_REAL_ESTATE_INPUT.termMonths),
    annualInterestRate: toNumber(
      "j",
      DEFAULT_REAL_ESTATE_INPUT.annualInterestRate,
    ),
    monthlyAdminFee: toNumber("adm", DEFAULT_REAL_ESTATE_INPUT.monthlyAdminFee),
    mipAnnualRate: toNumber("mip", DEFAULT_REAL_ESTATE_INPUT.mipAnnualRate),
    dfiAnnualRate: toNumber("dfi", DEFAULT_REAL_ESTATE_INPUT.dfiAnnualRate),
    extraMonthlyAmortization: toNumber(
      "extra",
      DEFAULT_REAL_ESTATE_INPUT.extraMonthlyAmortization,
    ),
    extraAmortizationMode:
      getParam("mode") === "reduce_installment"
        ? "reduce_installment"
        : "reduce_term",
  };

  const parsed = realEstateInputSchema.safeParse(candidate);
  if (!parsed.success) {
    return {
      input: DEFAULT_REAL_ESTATE_INPUT,
      showFullDetails: false,
    };
  }

  return {
    input: parsed.data,
    showFullDetails,
  };
}

import {
  type ConsortiumInputDTO,
  DEFAULT_CONSORTIUM_INPUT,
  consortiumInputSchema,
} from "@/application/schemas/consortium.schema";

export interface DecodedConsortiumState {
  input: ConsortiumInputDTO;
  showFullDetails: boolean;
}

export function encodeConsortiumToSearchParams(
  input: ConsortiumInputDTO,
  showFullDetails: boolean,
): URLSearchParams {
  const params = new URLSearchParams();
  params.set("product", "consortium");
  params.set("c", String(input.creditValue));
  params.set("p", String(input.termMonths));
  params.set("adm", String(input.adminFeePercent));
  params.set("fr", String(input.reserveFundPercent));

  if (showFullDetails) {
    params.set("full", "1");
    params.set("incc", String(input.annualIndexRate));
    params.set("seg", String(input.lifeInsuranceMonthlyPercent));
    if (input.bidType !== "none" && input.bidPercent > 0) {
      params.set("bt", input.bidType);
      params.set("bp", String(input.bidPercent));
      params.set("bm", String(input.bidMonth));
      params.set("be", input.bidEffect);
    }
  }

  return params;
}

export function decodeConsortiumFromSearchParams(
  rawParams: Record<string, string | string[] | undefined> | URLSearchParams,
): DecodedConsortiumState {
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
  const rawBidType = getParam("bt");

  const candidate = {
    creditValue: toNumber("c", DEFAULT_CONSORTIUM_INPUT.creditValue),
    termMonths: toNumber("p", DEFAULT_CONSORTIUM_INPUT.termMonths),
    adminFeePercent: toNumber("adm", DEFAULT_CONSORTIUM_INPUT.adminFeePercent),
    reserveFundPercent: toNumber(
      "fr",
      DEFAULT_CONSORTIUM_INPUT.reserveFundPercent,
    ),
    annualIndexRate: toNumber("incc", DEFAULT_CONSORTIUM_INPUT.annualIndexRate),
    lifeInsuranceMonthlyPercent: toNumber(
      "seg",
      DEFAULT_CONSORTIUM_INPUT.lifeInsuranceMonthlyPercent,
    ),
    bidType:
      rawBidType === "own_resources" || rawBidType === "embedded"
        ? rawBidType
        : "none",
    bidPercent: toNumber("bp", 0),
    bidMonth: toNumber("bm", DEFAULT_CONSORTIUM_INPUT.bidMonth),
    bidEffect:
      getParam("be") === "reduce_term" ? "reduce_term" : "reduce_installment",
  };

  const parsed = consortiumInputSchema.safeParse(candidate);
  if (!parsed.success) {
    return {
      input: DEFAULT_CONSORTIUM_INPUT,
      showFullDetails: false,
    };
  }

  return {
    input: parsed.data,
    showFullDetails,
  };
}

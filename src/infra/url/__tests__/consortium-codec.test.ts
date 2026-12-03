import { describe, expect, it } from "vitest";
import { DEFAULT_CONSORTIUM_INPUT } from "@/application/schemas/consortium.schema";
import {
  decodeConsortiumFromSearchParams,
  encodeConsortiumToSearchParams,
} from "../consortium-codec";

describe("consortium-codec", () => {
  it("round-trips a full consortium simulation through URLSearchParams", () => {
    const input = {
      ...DEFAULT_CONSORTIUM_INPUT,
      creditValue: 450_000,
      termMonths: 200,
      bidType: "embedded" as const,
      bidPercent: 20,
      bidMonth: 8,
      bidEffect: "reduce_term" as const,
    };

    const params = encodeConsortiumToSearchParams(input, true);
    const decoded = decodeConsortiumFromSearchParams(params);

    expect(decoded.showFullDetails).toBe(true);
    expect(decoded.input).toEqual(input);
  });
});

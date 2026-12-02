import { describe, expect, it } from "vitest";
import {
  formatPtBrNumber,
  formatPtBrTyping,
  parsePtBrNumber,
} from "../number-format";

describe("number-format (pt-BR)", () => {
  it("formats numbers with Brazilian thousand separators and comma decimals", () => {
    expect(formatPtBrNumber(500_000)).toBe("500.000");
    expect(formatPtBrNumber(10.5)).toBe("10,5");
    expect(formatPtBrNumber(null)).toBe("");
  });

  it("parses pt-BR strings back into numbers", () => {
    expect(parsePtBrNumber("500.000")).toBe(500_000);
    expect(parsePtBrNumber("10,5")).toBe(10.5);
    expect(parsePtBrNumber("1.250,75")).toBe(1250.75);
    expect(parsePtBrNumber("")).toBeNull();
  });

  it("formats live typing naturally without forcing ,00", () => {
    expect(formatPtBrTyping("500000")).toEqual({
      display: "500.000",
      numeric: 500_000,
    });
    expect(formatPtBrTyping("10,")).toEqual({
      display: "10,",
      numeric: 10,
    });
    expect(formatPtBrTyping("10,5")).toEqual({
      display: "10,5",
      numeric: 10.5,
    });
    expect(formatPtBrTyping("abc1234xyz")).toEqual({
      display: "1.234",
      numeric: 1234,
    });
  });
});

import { describe, expect, it } from "vitest";
import { formatMinorUnits, toMinorUnits } from "../lib/money";

describe("money", () => {
  it("converts decimal strings to minor units", () => {
    expect(toMinorUnits("500")).toBe(50000);
    expect(toMinorUnits("10.5")).toBe(1050);
    expect(toMinorUnits("0.09")).toBe(9);
  });

  it("rejects extra fraction digits", () => {
    expect(() => toMinorUnits("1.005")).toThrow(/2 decimal places/);
  });

  it("formats minor units as fixed decimals", () => {
    expect(formatMinorUnits(50000, "USD")).toBe("500.00 USD");
    expect(formatMinorUnits(1050, "NGN")).toBe("10.50 NGN");
  });
});

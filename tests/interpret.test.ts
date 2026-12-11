import { describe, expect, it } from "vitest";
import { interpretCommand } from "../lib/ai/interpret";

describe("interpretCommand", () => {
  it("reads the logo invoice", () => {
    const result = interpretCommand(
      "Invoice Tunde $500 for logo design, due in 7 days",
    );
    expect(result).toEqual({
      kind: "invoice",
      draft: {
        clientName: "Tunde",
        currency: "USD",
        description: "logo design",
        quantity: "1",
        unitPriceMinor: 50000,
        dueInDays: 7,
      },
    });
  });

  it("reads a code, a euro symbol, and a two-word name", () => {
    const result = interpretCommand(
      "Invoice Ada Nwosu €1200.50 for a brand workshop, due in 14 days",
    );
    expect(result.kind).toBe("invoice");
    if (result.kind !== "invoice") return;
    expect(result.draft.clientName).toBe("Ada Nwosu");
    expect(result.draft.currency).toBe("EUR");
    expect(result.draft.unitPriceMinor).toBe(120050);
    expect(result.draft.dueInDays).toBe(14);
  });

  it("uses the fallback currency when the line has no symbol", () => {
    const result = interpretCommand("Invoice Kofi 80 for a site visit", "GHS");
    expect(result.kind).toBe("invoice");
    if (result.kind !== "invoice") return;
    expect(result.draft.currency).toBe("GHS");
    expect(result.draft.unitPriceMinor).toBe(8000);
    expect(result.draft.dueInDays).toBeUndefined();
  });

  it("rejects a symbol that fights the code", () => {
    const result = interpretCommand("Invoice Tunde $500 EUR for logo design");
    expect(result.kind).toBe("unclear");
  });

  it("reads half, full, and an amount", () => {
    expect(interpretCommand("Tunde paid half")).toMatchObject({
      kind: "payment",
      clientName: "Tunde",
      portion: "half",
    });
    expect(interpretCommand("Ada Nwosu paid in full")).toMatchObject({
      portion: "full",
    });
    expect(interpretCommand("Tunde paid 250 USD")).toMatchObject({
      portion: "amount",
      amountMinor: 25000,
      currency: "USD",
    });
  });

  it("asks for a clearer line when the sentence is empty or vague", () => {
    expect(interpretCommand("   ").kind).toBe("unclear");
    expect(interpretCommand("hello").kind).toBe("unclear");
    expect(interpretCommand("Invoice Tunde for logo design").kind).toBe("unclear");
  });
});

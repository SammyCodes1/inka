import { describe, expect, it } from "vitest";
import { amountIsInText, resolveDueDate } from "../lib/ai/due-date";
import { readModelInvoice } from "../lib/ai/parse-command";

describe("resolveDueDate", () => {
  it("resolves in 7 days, next Friday, and the end of the month", () => {
    expect(resolveDueDate("due in 7 days", "2026-12-11")).toBe("2026-12-18");
    expect(resolveDueDate("due next Friday", "2026-12-11")).toBe("2026-12-18");
    expect(resolveDueDate("due at the end of the month", "2026-12-11")).toBe("2026-12-31");
  });
});

describe("readModelInvoice", () => {
  it("accepts an amount the user actually wrote", () => {
    const result = readModelInvoice(
      {
        client_name: "Tunde",
        description: "logo design",
        quantity: "1",
        unit_price: "500.00",
        currency: "USD",
        due_date: "2026-12-18",
      },
      "Invoice Tunde $500 for logo design, due in 7 days",
      "2026-12-11",
      "USD",
    );
    expect(result.kind).toBe("draft");
    if (result.kind !== "draft") return;
    expect(result.draft.unitPriceMinor).toBe(50000);
    expect(result.draft.dueInDays).toBe(7);
  });

  it("asks for the amount instead of inventing one", () => {
    const missing = readModelInvoice(
      { client_name: "Ada", description: "website", unit_price: null, question: "How much should I invoice Ada?" },
      "Invoice Ada for website",
      "2026-12-11",
      "USD",
    );
    expect(missing).toMatchObject({ kind: "question" });
    const invented = readModelInvoice(
      { client_name: "Ada", description: "website", unit_price: "900" },
      "Invoice Ada for website",
      "2026-12-11",
      "USD",
    );
    expect(invented.kind).toBe("question");
    expect(amountIsInText("Invoice Ada for website", 90000)).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { parsePaymentCommand } from "../lib/agent/payment-command";
import { followupToneForOverdue } from "../lib/ai/followup-tone";
import { renderFollowup } from "../lib/ai/followup";
import { formatMoney } from "../lib/invoices/format-money";
import { nextInvoiceNumber } from "../lib/invoices/next-number";
import { previewPayment, requestedPaymentMinor } from "../lib/invoices/payment-math";
import { isReminderDue } from "../lib/reminders/due";

const now = new Date("2026-12-18T12:00:00.000Z");

function reminder(overrides: Partial<Parameters<typeof isReminderDue>[0]> = {}) {
  return {
    userId: "user-a",
    scheduledFor: new Date("2026-12-18T08:00:00.000Z"),
    snoozedUntil: null,
    dismissedAt: null,
    readAt: null,
    invoiceStatus: "sent",
    ...overrides,
  };
}

describe("payments", () => {
  it("records half of a $500 invoice as $250 and partially paid", () => {
    const amount = requestedPaymentMinor({ portion: "half", totalMinor: 50000, openMinor: 50000 });
    const preview = previewPayment({ totalMinor: 50000, amountPaidMinor: 0, requestedMinor: amount });
    expect(amount).toBe(25000);
    expect(preview.status).toBe("partially_paid");
    expect(preview.balanceAfterMinor).toBe(25000);
    expect(preview.exceedsTotal).toBe(false);
    expect(formatMoney(preview.balanceAfterMinor, "USD")).toBe("$250.00");
  });

  it("marks the invoice paid when the full balance is recorded", () => {
    const preview = previewPayment({ totalMinor: 50000, amountPaidMinor: 25000, requestedMinor: 25000 });
    expect(preview.status).toBe("paid");
    expect(preview.balanceAfterMinor).toBe(0);
  });

  it("asks before a payment would pass the total", () => {
    const preview = previewPayment({ totalMinor: 50000, amountPaidMinor: 0, requestedMinor: 60000 });
    expect(preview.exceedsTotal).toBe(true);
    expect(preview.status).toBe("paid");
  });

  it("reads 50k, half, and an invoice number", () => {
    expect(parsePaymentCommand("Tunde paid half")).toMatchObject({ clientName: "Tunde", portion: "half" });
    expect(parsePaymentCommand("Tunde paid 50k")?.amountMinor).toBe(5_000_000);
    expect(parsePaymentCommand("INV-0003 paid in full")).toMatchObject({
      invoiceRef: "INV-0003",
      portion: "full",
    });
  });
});

describe("due reminders", () => {
  it("includes a scheduled reminder and a snooze that has arrived", () => {
    expect(isReminderDue(reminder(), now, "user-a")).toBe(true);
    expect(
      isReminderDue(
        reminder({ snoozedUntil: new Date("2026-12-18T11:00:00.000Z") }),
        now,
        "user-a",
      ),
    ).toBe(true);
  });

  it("skips future snoozes, dismissed reminders, paid invoices, and other users", () => {
    expect(
      isReminderDue(reminder({ snoozedUntil: new Date("2026-12-20T09:00:00.000Z") }), now, "user-a"),
    ).toBe(false);
    expect(isReminderDue(reminder({ dismissedAt: now }), now, "user-a")).toBe(false);
    expect(isReminderDue(reminder({ invoiceStatus: "paid" }), now, "user-a")).toBe(false);
    expect(isReminderDue(reminder({ invoiceStatus: "cancelled" }), now, "user-a")).toBe(false);
    expect(isReminderDue(reminder(), now, "user-b")).toBe(false);
  });
});

describe("follow-up tone", () => {
  it("chooses gentle, firm, and final from days overdue", () => {
    expect(followupToneForOverdue(-2)).toBe("gentle");
    expect(followupToneForOverdue(3)).toBe("gentle");
    expect(followupToneForOverdue(7)).toBe("firm");
    expect(followupToneForOverdue(14)).toBe("final");
  });

  it("includes the balance and the public link", () => {
    const note = renderFollowup({
      tone: "firm",
      clientName: "Tunde",
      invoiceNumber: "INV-0001",
      balanceLabel: "$250.00",
      dueLabel: "Dec 18, 2026",
      link: "http://localhost:3000/i/abc",
    });
    expect(note).toContain("$250.00");
    expect(note).toContain("http://localhost:3000/i/abc");
  });
});

describe("invoice numbers", () => {
  it("numbers each user from their own invoices", () => {
    expect(nextInvoiceNumber([])).toBe("INV-0001");
    expect(nextInvoiceNumber(["INV-0001", "INV-0009"])).toBe("INV-0010");
    expect(nextInvoiceNumber(["INV-0004"])).toBe("INV-0005");
  });
});

describe("money format", () => {
  it("formats dollars, euros, and naira", () => {
    expect(formatMoney(50000, "USD")).toBe("$500.00");
    expect(formatMoney(125050, "EUR")).toBe("€1,250.50");
    expect(formatMoney(15_000_000, "NGN")).toBe("₦150,000.00");
  });
});

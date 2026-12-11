import { describe, expect, it } from "vitest";
import { composeFollowup } from "../lib/ai/messages";
import { reminderInstants, reminderSchedule } from "../lib/reminders/schedule";

describe("reminderSchedule", () => {
  it("places reminders 2 days before, on the due date, 3 days after, and 7 days after", () => {
    expect(reminderSchedule("2026-12-18")).toEqual([
      { kind: "before_due", dueOn: "2026-12-16" },
      { kind: "on_due", dueOn: "2026-12-18" },
      { kind: "overdue", dueOn: "2026-12-21" },
      { kind: "overdue", dueOn: "2026-12-25" },
    ]);
  });

  it("sets 9:00 in the user's timezone", () => {
    const lagos = reminderInstants("2026-12-18", "Africa/Lagos");
    const york = reminderInstants("2026-12-18", "America/New_York");
    const auckland = reminderInstants("2026-12-18", "Pacific/Auckland");
    expect(lagos[1].scheduledFor.toISOString()).toBe("2026-12-18T08:00:00.000Z");
    expect(york[1].scheduledFor.toISOString()).toBe("2026-12-18T14:00:00.000Z");
    expect(auckland[1].scheduledFor.toISOString()).toBe("2026-12-17T20:00:00.000Z");
    expect(lagos.map((slot) => slot.kind)).toEqual(["before_due", "on_due", "overdue", "overdue"]);
  });
});

describe("composeFollowup", () => {
  it("writes a note the freelancer can copy", () => {
    const note = composeFollowup({
      tone: "gentle",
      clientName: "Tunde",
      invoiceNumber: "INV-0001",
      amountLabel: "500.00 USD",
      dueLabel: "Apr 18, 2026",
    });
    expect(note).toContain("Tunde");
    expect(note).toContain("INV-0001");
    expect(note).toContain("500.00 USD");
    expect(note).not.toMatch(/!/);
  });
});

import type { FollowupTone } from "@/lib/ai/followup";

export function composeFollowup(input: {
  tone: FollowupTone;
  clientName: string;
  invoiceNumber: string;
  amountLabel: string;
  dueLabel: string | null;
}): string {
  const { tone, clientName, invoiceNumber, amountLabel, dueLabel } = input;
  const subject = `${invoiceNumber} for ${amountLabel}`;
  if (tone === "gentle") {
    const due = dueLabel ? ` It is due ${dueLabel}.` : "";
    return `${clientName}, ${subject} is open.${due} Pay when you can, or tell me if the date should move.`;
  }
  if (tone === "firm") {
    const due = dueLabel ? ` It was due ${dueLabel}.` : "";
    return `${clientName}, ${subject} is still open.${due} Please pay it this week, or send the date you will.`;
  }
  return `${clientName}, ${subject} is still unpaid. This is the last note I will write before I pause the work. Pay it, or reply today.`;
}

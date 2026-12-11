import type { z } from "zod";
import { followupToneSchema } from "@/lib/ai/schemas";

export type FollowupTone = z.infer<typeof followupToneSchema>;

export function followupToneForOverdue(daysOverdue: number): FollowupTone {
  if (daysOverdue >= 14) return "final";
  if (daysOverdue >= 7) return "firm";
  return "gentle";
}

export function daysOverdue(dueDate: string, today: string): number {
  const due = Date.parse(`${dueDate}T00:00:00Z`);
  const current = Date.parse(`${today}T00:00:00Z`);
  return Math.round((current - due) / 86_400_000);
}

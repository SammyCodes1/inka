import type { z } from "zod";
import { followupToneSchema } from "@/lib/ai/schemas";

export type FollowupTone = z.infer<typeof followupToneSchema>;

export async function draftFollowup(input: {
  tone: FollowupTone;
  clientName: string;
  invoiceNumber: string;
}): Promise<string> {
  followupToneSchema.parse(input.tone);
  if (!input.clientName.trim() || !input.invoiceNumber.trim()) {
    throw new Error("Follow-up needs a client and an invoice number");
  }
  // TODO: draft a message the freelancer copies. Never send it.
  return "";
}

import { z } from "zod";
import { CURRENCIES } from "@/lib/currencies";

export const invoiceDraftSchema = z.object({
  clientName: z.string().trim().min(1),
  clientEmail: z.string().email().optional(),
  currency: z.enum(CURRENCIES),
  description: z.string().trim().min(1),
  quantity: z.string().regex(/^\d+(\.\d{1,2})?$/),
  unitPriceMinor: z.number().int().nonnegative(),
  dueInDays: z.number().int().positive().optional(),
  notes: z.string().optional(),
});

export type InvoiceDraft = z.infer<typeof invoiceDraftSchema>;

export const followupToneSchema = z.enum(["gentle", "firm", "final"]);

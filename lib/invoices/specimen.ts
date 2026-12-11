import type { Currency } from "@/lib/currencies";

export const SPECIMEN_CODE = "specimen";

export const specimenInvoice = {
  number: "INV-0104",
  businessName: "Studio North",
  clientName: "Tunde",
  description: "Logo design",
  quantity: "1",
  totalMinor: 50000,
  amountPaidMinor: 0,
  currency: "USD" as Currency,
  issuedOn: "2026-12-04",
  dueDate: "2026-12-18",
  paymentNote: "Specimen only. No payment is due, and nothing was sent.",
};

import type { InvoiceStatus } from "@/lib/invoices/status";

export type PaymentPortion = "half" | "full" | "amount";

export type PaymentPreview = {
  amountMinor: number;
  nextPaidMinor: number;
  balanceAfterMinor: number;
  status: Extract<InvoiceStatus, "paid" | "partially_paid">;
  exceedsTotal: boolean;
};

export function requestedPaymentMinor(input: {
  portion: PaymentPortion;
  totalMinor: number;
  openMinor: number;
  amountMinor?: number;
}): number {
  if (input.portion === "full") return input.openMinor;
  if (input.portion === "half") {
    return Math.min(input.openMinor, Math.floor(input.totalMinor / 2));
  }
  return input.amountMinor ?? 0;
}

export function previewPayment(input: {
  totalMinor: number;
  amountPaidMinor: number;
  requestedMinor: number;
}): PaymentPreview {
  if (!Number.isSafeInteger(input.requestedMinor) || input.requestedMinor <= 0) {
    throw new Error("Payment must be greater than zero");
  }
  const nextPaidMinor = input.amountPaidMinor + input.requestedMinor;
  if (!Number.isSafeInteger(nextPaidMinor)) {
    throw new Error("Payment is too large");
  }
  return {
    amountMinor: input.requestedMinor,
    nextPaidMinor,
    balanceAfterMinor: input.totalMinor - nextPaidMinor,
    status: nextPaidMinor >= input.totalMinor ? "paid" : "partially_paid",
    exceedsTotal: nextPaidMinor > input.totalMinor,
  };
}

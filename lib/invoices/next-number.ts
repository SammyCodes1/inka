import { formatInvoiceNumber } from "@/lib/invoices/format-number";

export function nextInvoiceNumber(existing: readonly string[]): string {
  let max = 0;
  for (const number of existing) {
    const match = /^INV-(\d+)$/.exec(number);
    if (!match) continue;
    const value = Number(match[1]);
    if (Number.isInteger(value) && value > max) max = value;
  }
  return formatInvoiceNumber(max + 1);
}

export const INVOICE_STATUSES = [
  "draft",
  "sent",
  "partially_paid",
  "paid",
  "cancelled",
] as const;

export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export function isInvoiceStatus(value: string): value is InvoiceStatus {
  return (INVOICE_STATUSES as readonly string[]).includes(value);
}

export function isOverdue(
  invoice: { status: InvoiceStatus; dueDate: string },
  today: string,
): boolean {
  if (invoice.status !== "sent" && invoice.status !== "partially_paid") {
    return false;
  }
  return invoice.dueDate < today;
}

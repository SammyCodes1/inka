import type { InvoiceStatus } from "@/lib/invoices/status";

export function statusLabel(status: InvoiceStatus): string {
  switch (status) {
    case "draft":
      return "Draft";
    case "sent":
      return "Issued";
    case "partially_paid":
      return "Partly paid";
    case "paid":
      return "Paid";
    case "cancelled":
      return "Cancelled";
  }
}

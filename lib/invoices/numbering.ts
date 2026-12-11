import { randomBytes } from "node:crypto";

export { formatInvoiceNumber } from "@/lib/invoices/format-number";

export function createPublicCode(): string {
  return randomBytes(9).toString("base64url");
}

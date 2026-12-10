import { randomBytes } from "node:crypto";

export function formatInvoiceNumber(sequence: number): string {
  if (!Number.isInteger(sequence) || sequence < 1) {
    throw new Error("Invoice sequence must be a positive integer");
  }
  return `INV-${String(sequence).padStart(4, "0")}`;
}

export function createPublicCode(): string {
  return randomBytes(9).toString("base64url");
}

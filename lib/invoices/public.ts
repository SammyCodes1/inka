import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { clients, invoiceItems, invoices, users } from "@/lib/db/schema";

export type PublicInvoice = {
  number: string;
  publicCode: string;
  businessName: string;
  clientName: string;
  description: string;
  quantity: string;
  currency: string;
  totalMinor: number;
  amountPaidMinor: number;
  issuedOn: string;
  dueDate: string;
  status: string;
  paymentNote: string;
};

export async function getPublicInvoice(code: string): Promise<PublicInvoice | null> {
  if (!process.env.DATABASE_URL || !code || code === "specimen") return null;
  const db = getDb();
  const rows = await db
    .select({
      id: invoices.id,
      number: invoices.number,
      publicCode: invoices.publicCode,
      currency: invoices.currency,
      issueDate: invoices.issueDate,
      dueDate: invoices.dueDate,
      status: invoices.status,
      notes: invoices.notes,
      total: invoices.total,
      amountPaid: invoices.amountPaid,
      clientName: clients.name,
      businessName: users.businessName,
      paymentInstructions: users.paymentInstructions,
    })
    .from(invoices)
    .innerJoin(clients, eq(invoices.clientId, clients.id))
    .innerJoin(users, eq(invoices.userId, users.id))
    .where(eq(invoices.publicCode, code))
    .limit(1);
  const invoice = rows[0];
  if (!invoice) return null;
  const items = await db
    .select({ description: invoiceItems.description, quantity: invoiceItems.quantity })
    .from(invoiceItems)
    .where(eq(invoiceItems.invoiceId, invoice.id));
  return {
    number: invoice.number,
    publicCode: invoice.publicCode,
    businessName: invoice.businessName || "Inka",
    clientName: invoice.clientName,
    description: items.map((item) => item.description).join(", ") || "Invoice",
    quantity: items.length === 1 ? items[0].quantity : String(items.length || 1),
    currency: invoice.currency,
    totalMinor: invoice.total,
    amountPaidMinor: invoice.amountPaid,
    issuedOn: invoice.issueDate,
    dueDate: invoice.dueDate,
    status: invoice.status,
    paymentNote: invoice.notes || invoice.paymentInstructions || "Pay from the details you already have.",
  };
}

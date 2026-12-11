import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { clients, followups, invoices, invoiceItems, payments, reminders, users } from "@/lib/db/schema";
import { lineTotal } from "@/lib/invoices/totals";
import { nextInvoiceNumber } from "@/lib/invoices/next-number";
import { previewPayment, requestedPaymentMinor, type PaymentPortion } from "@/lib/invoices/payment-math";
import { createPublicCode } from "@/lib/invoices/numbering";
import { reminderInstants } from "@/lib/reminders/schedule";
import type { Currency } from "@/lib/currencies";

export type OpenInvoiceMatch = {
  id: string;
  number: string;
  clientName: string;
  currency: string;
  totalMinor: number;
  amountPaidMinor: number;
  openMinor: number;
  dueDate: string;
  publicCode: string;
  status: string;
};

async function userTimeZone(userId: string): Promise<string> {
  const db = getDb();
  const rows = await db.select({ timezone: users.timezone }).from(users).where(eq(users.id, userId)).limit(1);
  return rows[0]?.timezone || "UTC";
}

export async function scheduleForSentInvoice(userId: string, invoiceId: string, dueDate: string): Promise<void> {
  const db = getDb();
  const existing = await db
    .select({ id: reminders.id })
    .from(reminders)
    .where(eq(reminders.invoiceId, invoiceId))
    .limit(1);
  if (existing.length > 0) return;
  const timeZone = await userTimeZone(userId);
  const slots = reminderInstants(dueDate, timeZone);
  await db.insert(reminders).values(
    slots.map((slot) => ({
      userId,
      invoiceId,
      kind: slot.kind,
      scheduledFor: slot.scheduledFor,
    })),
  );
}

export async function createSentInvoice(input: {
  userId: string;
  clientName: string;
  clientEmail?: string;
  description: string;
  quantity: string;
  unitPriceMinor: number;
  currency: Currency;
  issueDate: string;
  dueDate: string;
  notes?: string;
}): Promise<{ id: string; number: string; publicCode: string }> {
  const db = getDb();
  const name = input.clientName.trim();
  const found = await db
    .select()
    .from(clients)
    .where(and(eq(clients.userId, input.userId), sql`lower(${clients.name}) = lower(${name})`))
    .limit(1);
  const client =
    found[0] ??
    (
      await db
        .insert(clients)
        .values({ userId: input.userId, name, email: input.clientEmail || null })
        .returning()
    )[0];
  if (input.clientEmail && client.email !== input.clientEmail) {
    await db.update(clients).set({ email: input.clientEmail }).where(eq(clients.id, client.id));
  }
  const numbers = await db
    .select({ number: invoices.number })
    .from(invoices)
    .where(eq(invoices.userId, input.userId));
  const number = nextInvoiceNumber(numbers.map((row) => row.number));
  const total = lineTotal(input.quantity, input.unitPriceMinor);
  const publicCode = createPublicCode();
  const created = await db
    .insert(invoices)
    .values({
      userId: input.userId,
      clientId: client.id,
      number,
      publicCode,
      currency: input.currency,
      issueDate: input.issueDate,
      dueDate: input.dueDate,
      status: "sent",
      notes: input.notes || null,
      subtotal: total,
      total,
      amountPaid: 0,
    })
    .returning({ id: invoices.id });
  const invoiceId = created[0].id;
  await db.insert(invoiceItems).values({
    invoiceId,
    description: input.description,
    quantity: input.quantity,
    unitPrice: input.unitPriceMinor,
    lineTotal: total,
  });
  await scheduleForSentInvoice(input.userId, invoiceId, input.dueDate);
  return { id: invoiceId, number, publicCode };
}

export async function findOpenInvoices(input: {
  userId: string;
  clientName?: string;
  invoiceRef?: string;
}): Promise<OpenInvoiceMatch[]> {
  const db = getDb();
  const rows = await db
    .select({
      id: invoices.id,
      number: invoices.number,
      clientName: clients.name,
      currency: invoices.currency,
      total: invoices.total,
      amountPaid: invoices.amountPaid,
      dueDate: invoices.dueDate,
      publicCode: invoices.publicCode,
      status: invoices.status,
    })
    .from(invoices)
    .innerJoin(clients, eq(invoices.clientId, clients.id))
    .where(
      and(
        eq(invoices.userId, input.userId),
        sql`${invoices.status} in ('sent', 'partially_paid')`,
        input.invoiceRef ? sql`upper(${invoices.number}) = ${input.invoiceRef}` : undefined,
        input.clientName ? sql`lower(${clients.name}) = lower(${input.clientName})` : undefined,
      ),
    );
  return rows.map((row) => ({
    id: row.id,
    number: row.number,
    clientName: row.clientName,
    currency: row.currency,
    totalMinor: row.total,
    amountPaidMinor: row.amountPaid,
    openMinor: row.total - row.amountPaid,
    dueDate: row.dueDate,
    publicCode: row.publicCode,
    status: row.status,
  }));
}

export function confirmPayment(input: {
  invoice: OpenInvoiceMatch;
  portion: PaymentPortion;
  amountMinor?: number;
  currency?: string;
}) {
  if (input.currency && input.currency !== input.invoice.currency) {
    return {
      ok: false as const,
      message: `${input.invoice.number} is in ${input.invoice.currency}, not ${input.currency}.`,
    };
  }
  const requested = requestedPaymentMinor({
    portion: input.portion,
    totalMinor: input.invoice.totalMinor,
    openMinor: input.invoice.openMinor,
    amountMinor: input.amountMinor,
  });
  if (requested <= 0) {
    return { ok: false as const, message: `${input.invoice.number} has nothing left to record.` };
  }
  const preview = previewPayment({
    totalMinor: input.invoice.totalMinor,
    amountPaidMinor: input.invoice.amountPaidMinor,
    requestedMinor: requested,
  });
  return { ok: true as const, preview };
}

export async function recordPayment(input: {
  userId: string;
  invoiceId: string;
  amountMinor: number;
  paidOn: string;
  note?: string;
  confirmOverpay?: boolean;
}): Promise<
  | { ok: true; invoice: OpenInvoiceMatch }
  | { ok: false; message: string; needsOverpayConfirm?: boolean; preview?: ReturnType<typeof previewPayment> }
> {
  const db = getDb();
  const matches = await findOpenInvoices({ userId: input.userId });
  const invoice = matches.find((item) => item.id === input.invoiceId);
  if (!invoice) return { ok: false, message: "That invoice is not open." };
  let preview: ReturnType<typeof previewPayment>;
  try {
    preview = previewPayment({
      totalMinor: invoice.totalMinor,
      amountPaidMinor: invoice.amountPaidMinor,
      requestedMinor: input.amountMinor,
    });
  } catch {
    return { ok: false, message: "Enter a payment greater than zero." };
  }
  if (preview.exceedsTotal && !input.confirmOverpay) {
    return {
      ok: false,
      needsOverpayConfirm: true,
      preview,
      message: "That is more than the open balance.",
    };
  }
  const paidAt = new Date(`${input.paidOn}T12:00:00.000Z`);
  await db
    .update(invoices)
    .set({ amountPaid: preview.nextPaidMinor, status: preview.status, updatedAt: new Date() })
    .where(and(eq(invoices.id, input.invoiceId), eq(invoices.userId, input.userId)));
  await db.insert(payments).values({
    invoiceId: input.invoiceId,
    amount: preview.amountMinor,
    paidAt,
    note: input.note ?? null,
  });
  return {
    ok: true,
    invoice: {
      ...invoice,
      amountPaidMinor: preview.nextPaidMinor,
      openMinor: Math.max(0, preview.balanceAfterMinor),
      status: preview.status,
    },
  };
}

export async function listInvoicesForUser(userId: string) {
  const db = getDb();
  const rows = await db
    .select({
      id: invoices.id,
      number: invoices.number,
      currency: invoices.currency,
      issueDate: invoices.issueDate,
      dueDate: invoices.dueDate,
      status: invoices.status,
      notes: invoices.notes,
      total: invoices.total,
      amountPaid: invoices.amountPaid,
      clientName: clients.name,
    })
    .from(invoices)
    .innerJoin(clients, eq(invoices.clientId, clients.id))
    .where(eq(invoices.userId, userId))
    .orderBy(desc(invoices.createdAt));
  if (rows.length === 0) return [];
  const ids = rows.map((row) => row.id);
  const items = await db.select().from(invoiceItems).where(inArray(invoiceItems.invoiceId, ids));
  const history = await db.select().from(payments).where(inArray(payments.invoiceId, ids)).orderBy(desc(payments.paidAt));
  return rows.map((row) => {
    const item = items.find((entry) => entry.invoiceId === row.id);
    return {
      id: row.id,
      number: row.number,
      clientName: row.clientName,
      description: item?.description ?? "Invoice",
      currency: row.currency,
      quantity: item?.quantity ?? "1",
      unitPriceMinor: item?.unitPrice ?? row.total,
      totalMinor: row.total,
      amountPaidMinor: row.amountPaid,
      status: row.status,
      issuedOn: row.issueDate,
      dueDate: row.dueDate,
      notes: row.notes ?? "",
      payments: history
        .filter((payment) => payment.invoiceId === row.id)
        .map((payment) => ({
          id: payment.id,
          amountMinor: payment.amount,
          paidOn: new Date(payment.paidAt).toISOString().slice(0, 10),
        })),
    };
  });
}

export async function getInvoiceDetail(userId: string, invoiceId: string) {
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
      clientEmail: clients.email,
      businessName: users.businessName,
      paymentInstructions: users.paymentInstructions,
    })
    .from(invoices)
    .innerJoin(clients, eq(invoices.clientId, clients.id))
    .innerJoin(users, eq(invoices.userId, users.id))
    .where(and(eq(invoices.id, invoiceId), eq(invoices.userId, userId)))
    .limit(1);
  const invoice = rows[0];
  if (!invoice) return null;
  const items = await db.select().from(invoiceItems).where(eq(invoiceItems.invoiceId, invoiceId));
  const history = await db
    .select()
    .from(payments)
    .where(eq(payments.invoiceId, invoiceId))
    .orderBy(desc(payments.paidAt));
  return { invoice, items, payments: history };
}

export async function saveFollowup(input: {
  invoiceId: string;
  tone: string;
  message: string;
}): Promise<void> {
  const db = getDb();
  await db.insert(followups).values(input);
}

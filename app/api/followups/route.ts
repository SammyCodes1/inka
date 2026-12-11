import { and, eq } from "drizzle-orm";
import { draftFollowup } from "@/lib/ai/followup";
import { daysOverdue, followupToneForOverdue, type FollowupTone } from "@/lib/ai/followup-tone";
import { followupToneSchema } from "@/lib/ai/schemas";
import { getDb } from "@/lib/db/client";
import { clients, invoices, users } from "@/lib/db/schema";
import { formatIsoDate, todayIso } from "@/lib/dates";
import { formatMoney } from "@/lib/invoices/format-money";
import { saveFollowup } from "@/lib/invoices/store";
import { todayInZone } from "@/lib/reminders/schedule";
import { requireUserId } from "@/lib/session";

export async function POST(request: Request) {
  const userId = await requireUserId();
  if (!userId) return Response.json({ error: "Sign in required" }, { status: 401 });
  const body = (await request.json().catch(() => null)) as {
    invoiceId?: unknown;
    tone?: unknown;
    variant?: unknown;
    message?: unknown;
  } | null;
  if (!body || typeof body.invoiceId !== "string") {
    return Response.json({ error: "Choose an invoice first." }, { status: 400 });
  }
  const db = getDb();
  const rows = await db
    .select({
      id: invoices.id,
      number: invoices.number,
      publicCode: invoices.publicCode,
      currency: invoices.currency,
      dueDate: invoices.dueDate,
      total: invoices.total,
      amountPaid: invoices.amountPaid,
      status: invoices.status,
      clientName: clients.name,
      clientEmail: clients.email,
      businessName: users.businessName,
      timezone: users.timezone,
    })
    .from(invoices)
    .innerJoin(clients, eq(invoices.clientId, clients.id))
    .innerJoin(users, eq(invoices.userId, users.id))
    .where(and(eq(invoices.id, body.invoiceId), eq(invoices.userId, userId)))
    .limit(1);
  const invoice = rows[0];
  if (!invoice || invoice.status === "paid" || invoice.status === "cancelled") {
    return Response.json({ error: "That invoice is not open." }, { status: 404 });
  }
  const today = todayInZone(new Date(), invoice.timezone || "UTC");
  const late = daysOverdue(invoice.dueDate, today);
  const requested = followupToneSchema.safeParse(body.tone);
  const tone: FollowupTone = requested.success ? requested.data : followupToneForOverdue(late);
  const balance = invoice.total - invoice.amountPaid;
  const balanceLabel = formatMoney(balance, invoice.currency);
  const origin = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const link = `${origin.replace(/\/$/, "")}/i/${invoice.publicCode}`;
  const variant = typeof body.variant === "number" ? body.variant : 0;
  const message =
    typeof body.message === "string" && body.message.trim()
      ? body.message.trim()
      : await draftFollowup({
          tone,
          clientName: invoice.clientName,
          invoiceNumber: invoice.number,
          balanceLabel,
          dueLabel: formatIsoDate(invoice.dueDate),
          link,
          businessName: invoice.businessName || "I",
          daysOverdue: late,
          variant,
        });
  await saveFollowup({ invoiceId: invoice.id, tone, message });
  return Response.json({
    invoiceId: invoice.id,
    tone,
    message,
    link,
    balanceLabel,
    clientEmail: invoice.clientEmail,
    number: invoice.number,
    clientName: invoice.clientName,
    today: todayIso(),
  });
}

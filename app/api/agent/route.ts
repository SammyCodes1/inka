import { eq } from "drizzle-orm";
import { parseFollowupCommand, parsePaymentCommand } from "@/lib/agent/payment-command";
import { parseCommand } from "@/lib/ai/parse-command";
import { isCurrency } from "@/lib/currencies";
import { todayIso } from "@/lib/dates";
import { getDb } from "@/lib/db/client";
import { users } from "@/lib/db/schema";
import { saveTurn, listTurns } from "@/lib/agent/messages";
import { confirmPayment, findOpenInvoices } from "@/lib/invoices/store";
import { todayInZone } from "@/lib/reminders/schedule";
import { requireUserId } from "@/lib/session";

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return Response.json({ error: "Sign in required" }, { status: 401 });
  try {
    return Response.json({ messages: await listTurns(userId) });
  } catch {
    return Response.json({ messages: [] });
  }
}

async function reply(userId: string, message: string, payload: Record<string, unknown>) {
  try {
    await saveTurn(userId, message, payload);
  } catch {
    // The reply still returns if the history row cannot be stored.
  }
  return Response.json(payload);
}

export async function POST(request: Request) {
  const userId = await requireUserId();
  if (!userId) {
    return Response.json({ error: "Sign in required" }, { status: 401 });
  }
  const body = (await request.json().catch(() => null)) as { message?: unknown } | null;
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!message) {
    return Response.json({ error: "Type a line first." }, { status: 400 });
  }

  try {
  const payment = parsePaymentCommand(message);
  if (payment) {
    const matches = await findOpenInvoices({
      userId,
      clientName: payment.clientName,
      invoiceRef: payment.invoiceRef,
    });
    if (matches.length === 0) {
      const who = payment.invoiceRef ?? payment.clientName;
      return reply(userId, message, {
        kind: "message",
        text: `No open invoice for ${who}.`,
      });
    }
    const choices = matches.map((invoice) => {
      const result = confirmPayment({
        invoice,
        portion: payment.portion,
        amountMinor: payment.amountMinor,
        currency: payment.currency,
      });
      return { invoice, result };
    });
    if (choices.length > 1) {
      return reply(userId, message, { kind: "pick", choices });
    }
    const only = choices[0];
    if (!only.result.ok) {
      return reply(userId, message, { kind: "message", text: only.result.message });
    }
    return reply(userId, message, { kind: "confirm", invoice: only.invoice, preview: only.result.preview });
  }

  const followup = parseFollowupCommand(message);
  if (followup) {
    const matches = await findOpenInvoices({
      userId,
      clientName: followup.clientName,
      invoiceRef: followup.invoiceRef,
    });
    if (matches.length === 0) {
      return reply(userId, message, {
        kind: "message",
        text: `No open invoice for ${followup.invoiceRef ?? followup.clientName}.`,
      });
    }
    if (matches.length > 1) {
      return reply(userId, message, { kind: "followup-pick", invoices: matches });
    }
    return reply(userId, message, { kind: "followup", invoiceId: matches[0].id });
  }

  const db = getDb();
  const user = await db
    .select({ timezone: users.timezone, defaultCurrency: users.defaultCurrency })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  const timeZone = user[0]?.timezone || "UTC";
  const currency = user[0]?.defaultCurrency && isCurrency(user[0].defaultCurrency) ? user[0].defaultCurrency : "USD";
  const today = todayInZone(new Date(), timeZone) || todayIso();
  const parsed = await parseCommand(message, { today, timeZone, currency });
  if (parsed.kind === "draft") return reply(userId, message, { kind: "draft", draft: parsed.draft });
  if (parsed.kind === "question") return reply(userId, message, { kind: "question", question: parsed.question });
  return reply(userId, message, { kind: "message", text: parsed.message });
  } catch {
    return Response.json({ kind: "message", text: "That line could not be read." });
  }
}

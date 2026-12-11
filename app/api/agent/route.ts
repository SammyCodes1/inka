import { parseFollowupCommand, parsePaymentCommand } from "@/lib/agent/payment-command";
import { confirmPayment, findOpenInvoices } from "@/lib/invoices/store";
import { requireUserId } from "@/lib/session";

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
      return Response.json({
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
      return Response.json({ kind: "pick", choices });
    }
    const only = choices[0];
    if (!only.result.ok) {
      return Response.json({ kind: "message", text: only.result.message });
    }
    return Response.json({ kind: "confirm", invoice: only.invoice, preview: only.result.preview });
  }

  const followup = parseFollowupCommand(message);
  if (followup) {
    const matches = await findOpenInvoices({
      userId,
      clientName: followup.clientName,
      invoiceRef: followup.invoiceRef,
    });
    if (matches.length === 0) {
      return Response.json({
        kind: "message",
        text: `No open invoice for ${followup.invoiceRef ?? followup.clientName}.`,
      });
    }
    if (matches.length > 1) {
      return Response.json({ kind: "followup-pick", invoices: matches });
    }
    return Response.json({ kind: "followup", invoiceId: matches[0].id });
  }

  return Response.json({
    kind: "message",
    text: "Try: Tunde paid half. Or: Draft a follow-up for Tunde.",
  });
  } catch {
    return Response.json({ kind: "message", text: "That line could not be read." });
  }
}

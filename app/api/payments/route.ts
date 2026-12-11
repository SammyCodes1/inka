import { formatMoney } from "@/lib/invoices/format-money";
import { recordPayment } from "@/lib/invoices/store";
import { requireUserId } from "@/lib/session";
import { todayIso } from "@/lib/dates";

export async function POST(request: Request) {
  const userId = await requireUserId();
  if (!userId) return Response.json({ error: "Sign in required" }, { status: 401 });
  const body = (await request.json().catch(() => null)) as {
    invoiceId?: unknown;
    amountMinor?: unknown;
    paidOn?: unknown;
    note?: unknown;
    confirmOverpay?: unknown;
  } | null;
  if (!body || typeof body.invoiceId !== "string" || typeof body.amountMinor !== "number") {
    return Response.json({ error: "Choose an invoice and an amount." }, { status: 400 });
  }
  const paidOn = typeof body.paidOn === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.paidOn) ? body.paidOn : todayIso();
  let result: Awaited<ReturnType<typeof recordPayment>>;
  try {
    result = await recordPayment({
      userId,
      invoiceId: body.invoiceId,
      amountMinor: body.amountMinor,
      paidOn,
      note: typeof body.note === "string" ? body.note : undefined,
      confirmOverpay: body.confirmOverpay === true,
    });
  } catch {
    return Response.json({ error: "The payment was not recorded." }, { status: 500 });
  }
  if (!result.ok) {
    return Response.json({
      kind: result.needsOverpayConfirm ? "overpay" : "message",
      text: result.message,
      preview: result.preview,
    });
  }
  return Response.json({
    kind: "recorded",
    invoice: result.invoice,
    amountLabel: formatMoney(body.amountMinor, result.invoice.currency),
    balanceLabel: formatMoney(result.invoice.openMinor, result.invoice.currency),
    status: result.invoice.status,
  });
}

import { isCurrency } from "@/lib/currencies";
import { createSentInvoice, listInvoicesForUser } from "@/lib/invoices/store";
import { requireUserId } from "@/lib/session";
import { todayIso } from "@/lib/dates";

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return Response.json({ error: "Sign in required" }, { status: 401 });
  try {
    const invoices = await listInvoicesForUser(userId);
    return Response.json({ invoices });
  } catch {
    return Response.json({ error: "Invoices could not be loaded." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const userId = await requireUserId();
  if (!userId) return Response.json({ error: "Sign in required" }, { status: 401 });
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return Response.json({ error: "The draft is missing." }, { status: 400 });
  const clientName = typeof body.clientName === "string" ? body.clientName.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const quantity = typeof body.quantity === "string" ? body.quantity : "";
  const currency = typeof body.currency === "string" ? body.currency : "";
  const dueDate = typeof body.dueDate === "string" ? body.dueDate : "";
  const unitPriceMinor = body.unitPriceMinor;
  if (!clientName || !description || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate) || !isCurrency(currency)) {
    return Response.json({ error: "The draft needs a client, work, currency, and due date." }, { status: 400 });
  }
  if (typeof unitPriceMinor !== "number" || !Number.isSafeInteger(unitPriceMinor)) {
    return Response.json({ error: "The amount is not a whole number of minor units." }, { status: 400 });
  }
  try {
    const saved = await createSentInvoice({
      userId,
      clientName,
      clientEmail: typeof body.clientEmail === "string" ? body.clientEmail : undefined,
      description,
      quantity,
      unitPriceMinor,
      currency,
      issueDate: todayIso(),
      dueDate,
      notes: typeof body.notes === "string" ? body.notes : undefined,
    });
    return Response.json({ kind: "saved", ...saved });
  } catch {
    return Response.json({ error: "The invoice was not saved." }, { status: 400 });
  }
}

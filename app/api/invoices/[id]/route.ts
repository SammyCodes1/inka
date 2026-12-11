import { getInvoiceDetail } from "@/lib/invoices/store";
import { requireUserId } from "@/lib/session";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const userId = await requireUserId();
  if (!userId) return Response.json({ error: "Sign in required" }, { status: 401 });
  const { id } = await context.params;
  const detail = await getInvoiceDetail(userId, id);
  if (!detail) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(detail);
}

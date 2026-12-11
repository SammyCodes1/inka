import { renderToBuffer } from "@react-pdf/renderer";
import { InvoicePdfDocument } from "@/components/invoice-pdf";
import { getPublicInvoice } from "@/lib/invoices/public";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ code: string }> },
) {
  const { code } = await context.params;
  const invoice = await getPublicInvoice(code).catch(() => null);
  if (!invoice) {
    return new Response("This invoice is not on file.", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }
  const pdf = await renderToBuffer(<InvoicePdfDocument invoice={invoice} />);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `inline; filename="${invoice.number}.pdf"`,
    },
  });
}

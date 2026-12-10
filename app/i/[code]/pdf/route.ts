export const runtime = "nodejs";

export async function GET() {
  // TODO: render the invoice with @react-pdf/renderer.
  return new Response("PDF rendering is not implemented yet.", {
    status: 501,
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}

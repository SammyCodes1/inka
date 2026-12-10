export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-tight">Invoice</h1>
      {/* TODO: load the invoice, payments, and copy-ready follow-ups. */}
      <p className="mt-3 break-all text-sm text-stone-600">{id}</p>
    </main>
  );
}

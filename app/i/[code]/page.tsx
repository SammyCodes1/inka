import { InvoiceTemplate } from "@/components/invoice-template";

export default async function PublicInvoicePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      {/* TODO: load the invoice by public code. This page stays public. */}
      <InvoiceTemplate
        number="Invoice"
        clientName="Public invoice"
        currency=""
        totalLabel={code}
      />
    </main>
  );
}

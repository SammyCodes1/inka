import { Frame } from "@/components/frame";
import { InvoiceDocument, MissingInvoice } from "@/components/invoice-document";
import { SiteHeader } from "@/components/site-header";
import { specimenInvoice, SPECIMEN_CODE } from "@/lib/invoices/specimen";

export default async function PublicInvoicePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const specimen = code === SPECIMEN_CODE;

  return (
    <>
      <Frame />
      <SiteHeader />
      <main id="main" tabIndex={-1} className="site" style={{ paddingBlock: "48px 96px", maxWidth: 760 }}>
        {specimen ? (
          <InvoiceDocument
            invoice={{
              ...specimenInvoice,
              statusLabel: "Issued",
              overdue: false,
              specimen: true,
            }}
          />
        ) : (
          <MissingInvoice code={code} />
        )}
      </main>
    </>
  );
}

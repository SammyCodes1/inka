import { Frame } from "@/components/frame";
import { InvoiceDocument, MissingInvoice } from "@/components/invoice-document";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/button";
import { todayIso } from "@/lib/dates";
import { statusLabel } from "@/lib/invoices/labels";
import { getPublicInvoice } from "@/lib/invoices/public";
import { specimenInvoice, SPECIMEN_CODE } from "@/lib/invoices/specimen";
import { isInvoiceStatus, isOverdue } from "@/lib/invoices/status";

export const dynamic = "force-dynamic";

export default async function PublicInvoicePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const found = code === SPECIMEN_CODE ? null : await getPublicInvoice(code).catch(() => null);
  const today = todayIso();

  return (
    <>
      <Frame />
      <SiteHeader />
      <main id="main" tabIndex={-1} className="site" style={{ paddingBlock: "48px 96px", maxWidth: 760 }}>
        {code === SPECIMEN_CODE ? (
          <InvoiceDocument
            invoice={{
              ...specimenInvoice,
              statusLabel: "Issued",
              overdue: false,
              specimen: true,
            }}
          />
        ) : found ? (
          <>
            <InvoiceDocument
              invoice={{
                number: found.number,
                businessName: found.businessName,
                clientName: found.clientName,
                description: found.description,
                quantity: found.quantity,
                totalMinor: found.totalMinor,
                amountPaidMinor: found.amountPaidMinor,
                currency: found.currency,
                issuedOn: found.issuedOn,
                dueDate: found.dueDate,
                paymentNote: found.paymentNote,
                statusLabel: isInvoiceStatus(found.status) ? statusLabel(found.status) : found.status,
                overdue: isInvoiceStatus(found.status) ? isOverdue({ status: found.status, dueDate: found.dueDate }, today) : false,
              }}
            />
            <div className="action-row" style={{ marginTop: 16 }}>
              <Button href={`/i/${code}/pdf`} variant="secondary" size="lg">
                Download PDF
              </Button>
            </div>
          </>
        ) : (
          <MissingInvoice code={code} />
        )}
      </main>
    </>
  );
}

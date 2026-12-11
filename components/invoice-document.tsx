import { formatIsoDate } from "@/lib/dates";
import { formatMinorUnits } from "@/lib/money";

export type InvoiceView = {
  number: string;
  businessName: string;
  clientName: string;
  description: string;
  quantity: string;
  totalMinor: number;
  amountPaidMinor: number;
  currency: string;
  issuedOn: string;
  dueDate: string | null;
  paymentNote: string;
  statusLabel: string;
  overdue: boolean;
  specimen?: boolean;
};

export function InvoiceDocument({ invoice }: { invoice: InvoiceView }) {
  const balance = invoice.totalMinor - invoice.amountPaidMinor;
  return (
    <article className="sheet">
      {invoice.specimen ? (
        <p className="badge badge-warn">Specimen · no payment is due</p>
      ) : null}
      <header className="doc-head">
        <p className="mono">{invoice.number}</p>
        <h1 className="doc-title">{invoice.businessName}</h1>
        <p>
          Issued to {invoice.clientName}
          <span className="doc-dot" aria-hidden="true">
            ·
          </span>
          <span className={invoice.overdue ? "badge badge-danger" : "badge"}>
            {invoice.overdue ? "Overdue" : invoice.statusLabel}
          </span>
        </p>
      </header>
      <table className="doc-table">
        <thead>
          <tr>
            <th scope="col">Work</th>
            <th scope="col">Qty</th>
            <th scope="col">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>{invoice.description}</td>
            <td className="numeric">{invoice.quantity}</td>
            <td className="numeric">{formatMinorUnits(invoice.totalMinor, invoice.currency)}</td>
          </tr>
        </tbody>
      </table>
      <dl className="doc-totals">
        <div>
          <dt>Issued</dt>
          <dd>{formatIsoDate(invoice.issuedOn)}</dd>
        </div>
        <div>
          <dt>Due</dt>
          <dd>{invoice.dueDate ? formatIsoDate(invoice.dueDate) : "No due date"}</dd>
        </div>
        <div>
          <dt>Paid</dt>
          <dd className="numeric">{formatMinorUnits(invoice.amountPaidMinor, invoice.currency)}</dd>
        </div>
        <div>
          <dt>Open</dt>
          <dd className="numeric">{formatMinorUnits(balance, invoice.currency)}</dd>
        </div>
      </dl>
      <p className="doc-note">{invoice.paymentNote}</p>
    </article>
  );
}

export function MissingInvoice({ code }: { code: string }) {
  return (
    <article className="sheet">
      <p className="mono">Invoice</p>
      <h1 className="doc-title">This invoice is not on file.</h1>
      <p className="doc-note">
        The link <span className="numeric">{code}</span> does not match an issued invoice. Ask the
        person who sent it for a new link.
      </p>
    </article>
  );
}

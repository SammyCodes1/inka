"use client";

import Link from "next/link";
import { formatIsoDate, todayIso } from "@/lib/dates";
import { statusLabel } from "@/lib/invoices/labels";
import { isOverdue } from "@/lib/invoices/status";
import { formatMinorUnits } from "@/lib/money";
import { Button } from "@/components/button";
import { useWorkspace } from "@/components/workspace";

export function InvoiceList() {
  const { ready, invoices } = useWorkspace();
  const today = todayIso();

  return (
    <section>
      <h1 className="page-title">Invoices</h1>
      <p className="page-lede">Issued from the desk and kept in this browser.</p>
      {!ready ? (
        <p className="page-lede" aria-busy="true">
          Loading invoices…
        </p>
      ) : invoices.length === 0 ? (
        <div className="empty-state">
          <h2>You have no invoices yet.</h2>
          <p className="page-lede">Write one in a sentence on the desk. Nothing is sent to a client.</p>
          <div className="action-row" style={{ marginTop: 16 }}>
            <Button href="/app" size="lg">
              Write an invoice
            </Button>
          </div>
        </div>
      ) : (
        <ul style={{ margin: "20px 0 0", padding: 0, listStyle: "none" }}>
          {invoices.map((invoice) => {
            const overdue = invoice.dueDate
              ? isOverdue({ status: invoice.status, dueDate: invoice.dueDate }, today)
              : false;
            return (
              <li key={invoice.id}>
                <Link href={`/app/invoices/${invoice.id}`} className="row-link">
                  <strong>{invoice.clientName}</strong>
                  <span className="numeric">{formatMinorUnits(invoice.totalMinor, invoice.currency)}</span>
                  <span className="row-meta">
                    {invoice.number}
                    {invoice.dueDate ? ` · due ${formatIsoDate(invoice.dueDate)}` : ""}
                  </span>
                  <span className={overdue ? "badge badge-danger" : "badge"}>
                    {overdue ? "Overdue" : statusLabel(invoice.status)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

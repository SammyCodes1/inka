"use client";

import Link from "next/link";
import { formatMinorUnits } from "@/lib/money";
import { Button } from "@/components/button";
import { useWorkspace } from "@/components/workspace";

export function ClientList() {
  const { ready, invoices } = useWorkspace();
  const names = [...new Set(invoices.map((invoice) => invoice.clientName))].sort((a, b) =>
    a.localeCompare(b),
  );

  return (
    <section>
      <h1 className="page-title">Clients</h1>
      <p className="page-lede">People you have invoiced from this browser.</p>
      {!ready ? (
        <p className="page-lede" aria-busy="true">
          Loading clients…
        </p>
      ) : names.length === 0 ? (
        <div className="empty-state">
          <h2>No clients yet.</h2>
          <p className="page-lede">A client is added when you approve a draft.</p>
          <div className="action-row" style={{ marginTop: 16 }}>
            <Button href="/app" size="lg">
              Write an invoice
            </Button>
          </div>
        </div>
      ) : (
        <ul style={{ margin: "20px 0 0", padding: 0, listStyle: "none" }}>
          {names.map((name) => {
            const rows = invoices.filter((invoice) => invoice.clientName === name);
            return (
              <li key={name} className="row-link" style={{ gridTemplateColumns: "1fr" }}>
                <strong>{name}</strong>
                <span className="row-meta">
                  {rows.length} {rows.length === 1 ? "invoice" : "invoices"}
                  {" · "}
                  {rows
                    .map((invoice) => formatMinorUnits(invoice.totalMinor, invoice.currency))
                    .join(", ")}
                </span>
                <span className="row-meta">
                  {rows.map((invoice) => (
                    <Link key={invoice.id} href={`/app/invoices/${invoice.id}`}>
                      {invoice.number}
                    </Link>
                  ))}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

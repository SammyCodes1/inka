"use client";

import { useCallback, useEffect, useState } from "react";
import { FollowupPanel } from "@/components/followup-panel";
import { InvoiceDocument } from "@/components/invoice-document";
import { InvoiceDetail } from "@/components/invoice-detail";
import { Button } from "@/components/button";
import { formatIsoDate, todayIso } from "@/lib/dates";
import { formatMoney } from "@/lib/invoices/format-money";
import { statusLabel } from "@/lib/invoices/labels";
import { isInvoiceStatus, isOverdue } from "@/lib/invoices/status";
import { toMinorUnits } from "@/lib/money";

type PaymentRow = { id: string; amount: number; paidAt: string; note: string | null };
type Detail = {
  invoice: {
    id: string;
    number: string;
    currency: string;
    issueDate: string;
    dueDate: string;
    status: string;
    notes: string | null;
    total: number;
    amountPaid: number;
    clientName: string;
    businessName: string | null;
    paymentInstructions: string | null;
  };
  items: { description: string; quantity: string }[];
  payments: PaymentRow[];
};

export function InvoiceScreen({ id }: { id: string }) {
  const [detail, setDetail] = useState<Detail | "local" | "loading">("loading");
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [paidOn, setPaidOn] = useState(todayIso());
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [overpay, setOverpay] = useState<number | null>(null);

  const load = useCallback(async () => {
    const response = await fetch(`/api/invoices/${id}`);
    if (!response.ok) {
      setDetail("local");
      return;
    }
    setDetail((await response.json()) as Detail);
  }, [id]);

  useEffect(() => {
    void load();
    const params = new URLSearchParams(window.location.search);
    if (params.get("pay") === "1") setOpen(true);
  }, [load]);

  async function send(amountMinor: number, confirmOverpay = false) {
    setError("");
    const response = await fetch("/api/payments", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ invoiceId: id, amountMinor, paidOn, note, confirmOverpay }),
    });
    const body = (await response.json()) as { kind?: string; text?: string; error?: string };
    if (body.kind === "overpay") {
      setOverpay(amountMinor);
      setError("That is more than the open balance. Confirm to record it anyway.");
      return;
    }
    if (!response.ok || body.kind === "message") {
      setError(body.text ?? body.error ?? "The payment was not recorded.");
      return;
    }
    setOpen(false);
    setAmount("");
    setOverpay(null);
    setMessage("Payment recorded.");
    window.dispatchEvent(new Event("inka-reminders"));
    await load();
  }

  if (detail === "loading") return <p aria-busy="true">Loading the invoice…</p>;
  if (detail === "local") return <InvoiceDetail id={id} />;

  const invoice = detail.invoice;
  const openMinor = invoice.total - invoice.amountPaid;
  const status = isInvoiceStatus(invoice.status) ? invoice.status : "draft";
  const overdue = isOverdue({ status, dueDate: invoice.dueDate }, todayIso());

  return (
    <div className="desk-grid">
      <InvoiceDocument
        invoice={{
          number: invoice.number,
          businessName: invoice.businessName || "Your studio",
          clientName: invoice.clientName,
          description: detail.items[0]?.description || "Invoice",
          quantity: detail.items[0]?.quantity || "1",
          totalMinor: invoice.total,
          amountPaidMinor: invoice.amountPaid,
          currency: invoice.currency,
          issuedOn: invoice.issueDate,
          dueDate: invoice.dueDate,
          paymentNote: invoice.notes || invoice.paymentInstructions || "Pay from the details you already have.",
          statusLabel: statusLabel(status),
          overdue,
        }}
      />
      <aside>
        <h2 className="page-title">Payments</h2>
        <p className="page-lede">Open balance {formatMoney(openMinor, invoice.currency)}.</p>
        <div className="action-row" style={{ marginTop: 12 }}>
          <Button type="button" size="lg" disabled={openMinor <= 0} onClick={() => setOpen(true)}>
            Record payment
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="lg"
            disabled={openMinor <= 0}
            onClick={() => void send(openMinor)}
          >
            Mark paid
          </Button>
        </div>
        {message ? <p role="status">{message}</p> : null}
        <h3 className="page-title" style={{ marginTop: 24 }}>
          History
        </h3>
        {detail.payments.length === 0 ? (
          <p className="page-lede">No payments recorded.</p>
        ) : (
          <ul style={{ margin: "8px 0 0", padding: 0, listStyle: "none" }}>
            {detail.payments.map((payment) => (
              <li key={payment.id} className="row-link" style={{ gridTemplateColumns: "1fr" }}>
                <strong className="numeric">{formatMoney(payment.amount, invoice.currency)}</strong>
                <span className="row-meta">
                  {formatIsoDate(payment.paidAt.slice(0, 10))}
                  {payment.note ? ` · ${payment.note}` : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
        <div style={{ marginTop: 24 }}>
          <FollowupPanel invoiceId={invoice.id} />
        </div>
      </aside>
      <dialog className="pay-dialog" open={open} onClose={() => setOpen(false)}>
        <form
          method="dialog"
          onSubmit={(event) => {
            event.preventDefault();
            try {
              void send(toMinorUnits(amount), overpay !== null);
            } catch {
              setError("Write the amount as 250 or 250.00.");
            }
          }}
        >
          <h2 className="page-title">Record payment</h2>
          <label className="field" style={{ marginTop: 12 }}>
            <span>Amount in {invoice.currency}</span>
            <input inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} />
          </label>
          <label className="field" style={{ marginTop: 12 }}>
            <span>Date</span>
            <input type="date" value={paidOn} onChange={(event) => setPaidOn(event.target.value)} />
          </label>
          <label className="field" style={{ marginTop: 12 }}>
            <span>Note</span>
            <input value={note} onChange={(event) => setNote(event.target.value)} />
          </label>
          {error ? <p className="error">{error}</p> : null}
          <div className="action-row" style={{ marginTop: 16 }}>
            <Button type="submit" size="lg">
              {overpay !== null ? "Confirm extra payment" : "Confirm payment"}
            </Button>
            <Button type="button" variant="ghost" size="lg" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </dialog>
    </div>
  );
}

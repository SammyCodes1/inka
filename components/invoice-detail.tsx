"use client";

import Link from "next/link";
import { useState } from "react";
import type { FollowupTone } from "@/lib/ai/followup";
import { composeFollowup } from "@/lib/ai/messages";
import { followupToneSchema } from "@/lib/ai/schemas";
import { formatIsoDate, todayIso } from "@/lib/dates";
import { InvoiceDocument } from "@/components/invoice-document";
import { statusLabel } from "@/lib/invoices/labels";
import { isOverdue } from "@/lib/invoices/status";
import { formatMinorUnits, toMinorUnits } from "@/lib/money";
import { reminderSchedule } from "@/lib/reminders/schedule";
import { Button } from "@/components/button";
import { useWorkspace } from "@/components/workspace";

const tones = followupToneSchema.options;

export function InvoiceDetail({ id }: { id: string }) {
  const workspace = useWorkspace();
  const invoice = workspace.invoices.find((item) => item.id === id);
  const [tone, setTone] = useState<FollowupTone>("gentle");
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  if (!workspace.ready) {
    return <p aria-busy="true">Loading the invoice…</p>;
  }

  if (!invoice) {
    return (
      <div className="empty-state">
        <h1 className="page-title">This invoice is not in this browser.</h1>
        <p className="page-lede">It may have been issued on another browser, or the database is not connected yet.</p>
        <div className="action-row" style={{ marginTop: 16 }}>
          <Button href="/app/invoices" size="lg">
            Back to invoices
          </Button>
        </div>
      </div>
    );
  }

  const today = todayIso();
  const overdue = invoice.dueDate
    ? isOverdue({ status: invoice.status, dueDate: invoice.dueDate }, today)
    : false;
  const open = invoice.totalMinor - invoice.amountPaidMinor;
  const note = composeFollowup({
    tone,
    clientName: invoice.clientName,
    invoiceNumber: invoice.number,
    amountLabel: formatMinorUnits(open, invoice.currency),
    dueLabel: invoice.dueDate ? formatIsoDate(invoice.dueDate) : null,
  });
  const slots = invoice.dueDate ? reminderSchedule(invoice.dueDate) : [];

  async function copyNote() {
    try {
      await navigator.clipboard.writeText(note);
      setMessage("Copied. Send it yourself.");
    } catch {
      setMessage("Select the note and copy it. Inka does not send it.");
    }
  }

  return (
    <div className="desk-grid">
      <section>
        <p className="page-lede">
          <Link href="/app/invoices">Invoices</Link>
          {" · "}
          {invoice.number}
        </p>
        <InvoiceDocument
          invoice={{
            number: invoice.number,
            businessName: workspace.settings.businessName,
            clientName: invoice.clientName,
            description: invoice.description,
            quantity: invoice.quantity,
            totalMinor: invoice.totalMinor,
            amountPaidMinor: invoice.amountPaidMinor,
            currency: invoice.currency,
            issuedOn: invoice.issuedOn,
            dueDate: invoice.dueDate,
            paymentNote: invoice.notes || workspace.settings.paymentNote,
            statusLabel: statusLabel(invoice.status),
            overdue,
          }}
        />
      </section>
      <aside>
        <h2 className="page-title">Record a payment</h2>
        <p className="page-lede">You record what arrived. Inka does not see the transfer.</p>
        <form
          className="field"
          style={{ marginTop: 16 }}
          onSubmit={(event) => {
            event.preventDefault();
            setError("");
            setMessage("");
            let minor = 0;
            try {
              minor = toMinorUnits(amount);
            } catch {
              setError("Write the amount as 250 or 250.00.");
              return;
            }
            const result = workspace.recordAmount(invoice.id, minor);
            if (!result.ok) {
              setError(result.message);
              return;
            }
            setAmount("");
            setMessage(`Recorded ${formatMinorUnits(minor, invoice.currency)}.`);
          }}
        >
          <label htmlFor="payment-amount">Amount in {invoice.currency}</label>
          <input
            id="payment-amount"
            inputMode="decimal"
            autoComplete="off"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "payment-error" : undefined}
          />
          {error ? (
            <p id="payment-error" className="error">
              {error}
            </p>
          ) : (
            <p className="hint">Open balance {formatMinorUnits(open, invoice.currency)}.</p>
          )}
          <div className="action-row">
            <Button type="submit" size="lg" disabled={open <= 0}>
              Record payment
            </Button>
          </div>
          {open <= 0 ? <p className="hint">This invoice is paid.</p> : null}
        </form>

        <h2 className="page-title" style={{ marginTop: 32 }}>
          Copy a reminder
        </h2>
        <div className="chip-row" role="radiogroup" aria-label="Reminder tone" style={{ marginTop: 12 }}>
          {tones.map((item) => (
            <label key={item} className={item === tone ? "chip chip-on" : "chip"}>
              <input
                className="sr-only"
                type="radio"
                name="detail-tone"
                value={item}
                checked={tone === item}
                onChange={() => setTone(item)}
              />
              {item}
            </label>
          ))}
        </div>
        <label className="field" style={{ marginTop: 12 }}>
          <span>Note to copy</span>
          <textarea readOnly value={note} rows={5} />
        </label>
        <div className="action-row" style={{ marginTop: 12 }}>
          <Button type="button" variant="secondary" size="lg" onClick={() => void copyNote()}>
            Copy note
          </Button>
        </div>
        {message ? <p role="status">{message}</p> : null}
        {slots.length > 0 ? (
          <ul className="page-lede" style={{ paddingLeft: 18 }}>
            {slots.map((slot) => (
              <li key={slot.kind}>
                {slot.kind === "before_due" ? "Before due" : slot.kind === "on_due" ? "Due" : "Past due"}{" "}
                {formatIsoDate(slot.dueOn)}
              </li>
            ))}
          </ul>
        ) : null}
      </aside>
    </div>
  );
}

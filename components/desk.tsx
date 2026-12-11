"use client";

import { useEffect, useMemo, useState } from "react";
import { interpretCommand, type Interpretation } from "@/lib/ai/interpret";
import { composeFollowup } from "@/lib/ai/messages";
import { invoiceDraftSchema } from "@/lib/ai/schemas";
import type { Currency } from "@/lib/currencies";
import { CURRENCIES } from "@/lib/currencies";
import { addIsoDays, formatIsoDate, todayIso } from "@/lib/dates";
import { statusLabel } from "@/lib/invoices/labels";
import { isOverdue } from "@/lib/invoices/status";
import { formatMoney } from "@/lib/invoices/format-money";
import { formatMinorUnits, toMinorUnits } from "@/lib/money";
import { Button } from "@/components/button";
import { FollowupPanel } from "@/components/followup-panel";
import { ReminderPanel } from "@/components/reminder-panel";
import { useWorkspace, type SessionInvoice } from "@/components/workspace";

const starters = [
  "Invoice Tunde $500 for logo design, due in 7 days",
  "Tunde paid half",
  "Draft a follow-up for Tunde",
];

const tones = ["gentle", "firm", "final"] as const;

type DraftForm = {
  clientName: string;
  description: string;
  amount: string;
  currency: Currency;
  quantity: string;
  dueInDays: string;
  notes: string;
};

function decimalFromMinor(minor: number): string {
  const whole = Math.trunc(Math.abs(minor) / 100);
  const fraction = String(Math.abs(minor) % 100).padStart(2, "0");
  return `${whole}.${fraction}`;
}

type PayPreview = {
  amountMinor: number;
  balanceAfterMinor: number;
  exceedsTotal: boolean;
  status: string;
};

type PayInvoice = {
  id: string;
  number: string;
  clientName: string;
  currency: string;
};

type AgentCard =
  | { kind: "message"; text: string }
  | {
      kind: "pick";
      choices: Array<{ invoice: PayInvoice; result: { ok: boolean; preview?: PayPreview; message?: string } }>;
    }
  | { kind: "confirm"; invoice: PayInvoice; preview: PayPreview; confirmOverpay?: boolean }
  | { kind: "followup"; invoiceId: string }
  | { kind: "followup-pick"; invoices: PayInvoice[] };

function MoneyLines({ rows }: { rows: { currency: string; minor: number }[] }) {
  if (rows.length === 0) return <span className="numeric">—</span>;
  return (
    <span className="money-stack">
      {rows.map((row) => (
        <span key={row.currency} className="numeric">
          {formatMinorUnits(row.minor, row.currency)}
        </span>
      ))}
    </span>
  );
}

export function Desk() {
  const workspace = useWorkspace();
  const [command, setCommand] = useState("");
  const [draft, setDraft] = useState<DraftForm | null>(null);
  const [reading, setReading] = useState<Interpretation | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [issued, setIssued] = useState<SessionInvoice | null>(null);
  const [tone, setTone] = useState<(typeof tones)[number]>("gentle");
  const [copied, setCopied] = useState("");
  const [card, setCard] = useState<AgentCard | null>(null);
  const [history, setHistory] = useState<Array<{ id: string; role: "user" | "assistant"; content: string }>>([]);

  useEffect(() => {
    let ignore = false;
    async function loadHistory() {
      const response = await fetch("/api/agent");
      if (!response.ok) return;
      const body = (await response.json()) as {
        messages?: Array<{ id: string; role: "user" | "assistant"; content: string; payload?: Record<string, unknown> }>;
      };
      if (ignore || !body.messages) return;
      setHistory(body.messages.map((item) => ({ id: item.id, role: item.role, content: item.content })));
      const last = [...body.messages].reverse().find((item) => item.role === "assistant");
      const payload = last?.payload;
      if (!payload || typeof payload !== "object") return;
      if (payload.kind === "draft" && payload.draft && typeof payload.draft === "object") {
        const draftBody = payload.draft as {
          clientName: string;
          description: string;
          unitPriceMinor: number;
          currency: DraftForm["currency"];
          quantity: string;
          dueInDays?: number;
        };
        setDraft({
          clientName: draftBody.clientName,
          description: draftBody.description,
          amount: decimalFromMinor(draftBody.unitPriceMinor),
          currency: draftBody.currency,
          quantity: draftBody.quantity,
          dueInDays: draftBody.dueInDays ? String(draftBody.dueInDays) : "",
          notes: "",
        });
      } else if (payload.kind === "question" && typeof payload.question === "string") {
        setError(payload.question);
      } else if (typeof payload.kind === "string" && payload.kind !== "message") {
        setCard(payload as AgentCard);
      }
    }
    void loadHistory();
    return () => {
      ignore = true;
    };
  }, []);

  const today = todayIso();
  const month = today.slice(0, 7);

  const stats = useMemo(() => {
    const open = workspace.invoices.filter(
      (invoice) => invoice.status === "sent" || invoice.status === "partially_paid",
    );
    const outstanding = new Map<string, number>();
    const paid = new Map<string, number>();
    let overdue = 0;
    for (const invoice of open) {
      const balance = invoice.totalMinor - invoice.amountPaidMinor;
      outstanding.set(invoice.currency, (outstanding.get(invoice.currency) ?? 0) + balance);
      if (invoice.dueDate && isOverdue({ status: invoice.status, dueDate: invoice.dueDate }, today)) {
        overdue += 1;
      }
    }
    for (const invoice of workspace.invoices) {
      for (const payment of invoice.payments) {
        if (!payment.paidOn.startsWith(month)) continue;
        paid.set(invoice.currency, (paid.get(invoice.currency) ?? 0) + payment.amountMinor);
      }
    }
    const chase = [...open].sort((a, b) => {
      const aOver = a.dueDate ? isOverdue({ status: a.status, dueDate: a.dueDate }, today) : false;
      const bOver = b.dueDate ? isOverdue({ status: b.status, dueDate: b.dueDate }, today) : false;
      if (aOver !== bOver) return aOver ? -1 : 1;
      return (a.dueDate ?? "9999-99-99").localeCompare(b.dueDate ?? "9999-99-99");
    })[0];
    return {
      outstanding: [...outstanding.entries()].map(([currency, minor]) => ({ currency, minor })),
      paid: [...paid.entries()].map(([currency, minor]) => ({ currency, minor })),
      overdue,
      chase,
    };
  }, [month, today, workspace.invoices]);

  if (!workspace.ready) {
    return (
      <div aria-busy="true">
        <p className="sr-only">Loading the desk</p>
        <div className="kpi-row">
          {["Outstanding", "Overdue", "Paid this month", "Chase next"].map((label) => (
            <article key={label} className="kpi">
              <p className="kpi-label">{label}</p>
              <p className="kpi-value numeric">—</p>
            </article>
          ))}
        </div>
      </div>
    );
  }

  async function confirmPayment(invoice: PayInvoice, preview: PayPreview, confirmOverpay = false) {
    const response = await fetch("/api/payments", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ invoiceId: invoice.id, amountMinor: preview.amountMinor, confirmOverpay }),
    });
    const body = (await response.json()) as {
      kind?: string;
      text?: string;
      error?: string;
      amountLabel?: string;
      balanceLabel?: string;
      status?: string;
    };
    if (body.kind === "overpay") {
      setCard({ kind: "confirm", invoice, preview, confirmOverpay: true });
      setMessage("That is more than the open balance. Confirm again to record it.");
      return;
    }
    if (body.kind !== "recorded") {
      setError(body.text ?? body.error ?? "The payment was not recorded.");
      return;
    }
    workspace.syncPayment(invoice.number, preview.amountMinor);
    setCard(null);
    const status = body.status === "paid" ? "Paid" : "Partially paid";
    setMessage(`Recorded ${body.amountLabel} on ${invoice.number}. Balance ${body.balanceLabel}. ${status}.`);
    window.dispatchEvent(new Event("inka-reminders"));
  }

  function remember(userText: string, assistantText: string) {
    setHistory((current) => [
      ...current,
      { id: crypto.randomUUID(), role: "user", content: userText },
      { id: crypto.randomUUID(), role: "assistant", content: assistantText },
    ]);
  }

  async function submitCommand() {
    setError("");
    setCopied("");
    try {
      const response = await fetch("/api/agent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: command }),
      });
      const body = (await response.json()) as Record<string, unknown>;
      if (response.ok && body.kind === "draft" && body.draft && typeof body.draft === "object") {
        const draftBody = body.draft as {
          clientName: string;
          description: string;
          unitPriceMinor: number;
          currency: DraftForm["currency"];
          quantity: string;
          dueInDays?: number;
        };
        setDraft({
          clientName: draftBody.clientName,
          description: draftBody.description,
          amount: decimalFromMinor(draftBody.unitPriceMinor),
          currency: draftBody.currency,
          quantity: draftBody.quantity,
          dueInDays: draftBody.dueInDays ? String(draftBody.dueInDays) : "",
          notes: "",
        });
        setCard(null);
        setIssued(null);
        setMessage("Done. Check the draft, then approve it. Nothing is sent.");
        remember(command, "Here is the draft. Check it, then approve it. Nothing is sent.");
        return;
      }
      if (response.ok && body.kind === "question" && typeof body.question === "string") {
        setDraft(null);
        setCard(null);
        setError(body.question);
        remember(command, body.question);
        return;
      }
      if (response.ok && typeof body.kind === "string") {
        setCard(body as AgentCard);
        setDraft(null);
        setReading(null);
        const text = body.kind === "message" && typeof body.text === "string" ? body.text : "Done.";
        if (body.kind === "message") setMessage(text);
        remember(command, text);
        return;
      }
    } catch {
      // The local reader still handles a few fixed sentences.
    }
    const result = interpretCommand(command, workspace.settings.defaultCurrency);
    setReading(result);
    setCard(null);
    if (result.kind === "invoice") {
      setDraft({
        clientName: result.draft.clientName,
        description: result.draft.description,
        amount: decimalFromMinor(result.draft.unitPriceMinor),
        currency: result.draft.currency,
        quantity: result.draft.quantity,
        dueInDays: result.draft.dueInDays ? String(result.draft.dueInDays) : "",
        notes: "",
      });
      setIssued(null);
      setMessage("Done. Check the draft, then approve it. Nothing is sent.");
      return;
    }
    if (result.kind === "payment") {
      setMessage("Use the payment line as written, for example: Tunde paid half.");
      return;
    }
    setDraft(null);
    setMessage("");
    setError(result.message);
  }

  async function approveDraft() {
    if (!draft) return;
    setError("");
    let unitPriceMinor = 0;
    try {
      unitPriceMinor = toMinorUnits(draft.amount);
    } catch {
      setError("Write the amount as 500 or 500.50, with at most 2 decimal places.");
      return;
    }
    const dueInDays = draft.dueInDays.trim() ? Number(draft.dueInDays) : undefined;
    const parsed = invoiceDraftSchema.safeParse({
      clientName: draft.clientName,
      description: draft.description,
      currency: draft.currency,
      quantity: draft.quantity,
      unitPriceMinor,
      dueInDays,
      notes: draft.notes || undefined,
    });
    if (!parsed.success) {
      setError("The draft needs a client, a description, a quantity, and a due date of at least 1 day if you set one.");
      return;
    }
    let saved: { id: string; number: string } | undefined;
    let saveNote = "Saved in this browser. Add a due date to schedule reminders.";
    if (parsed.data.dueInDays) {
      const dueDate = addIsoDays(todayIso(), parsed.data.dueInDays);
      const response = await fetch("/api/invoices", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...parsed.data, dueDate, notes: draft.notes }),
      });
      const body = (await response.json()) as { id?: string; number?: string; error?: string };
      if (response.ok && body.id && body.number) {
        saved = { id: body.id, number: body.number };
        saveNote = `Issued ${body.number}. Reminders are scheduled. Nothing was sent.`;
      } else {
        saveNote = body.error ?? "Saved in this browser only. The database did not store it.";
      }
    }
    const invoice = workspace.issueInvoice(parsed.data, draft.notes, saved);
    setIssued(invoice);
    setDraft(null);
    setMessage(saved ? saveNote : `${saveNote} Local number ${invoice.number}.`);
  }

  async function copyNote() {
    if (!issued) return;
    const note = composeFollowup({
      tone,
      clientName: issued.clientName,
      invoiceNumber: issued.number,
      amountLabel: formatMinorUnits(issued.totalMinor - issued.amountPaidMinor, issued.currency),
      dueLabel: issued.dueDate ? formatIsoDate(issued.dueDate) : null,
    });
    try {
      await navigator.clipboard.writeText(note);
      setCopied("Copied. Send it yourself.");
    } catch {
      setCopied("Select the note and copy it. Inka does not send it.");
    }
  }

  const followup = issued
    ? composeFollowup({
        tone,
        clientName: issued.clientName,
        invoiceNumber: issued.number,
        amountLabel: formatMinorUnits(issued.totalMinor - issued.amountPaidMinor, issued.currency),
        dueLabel: issued.dueDate ? formatIsoDate(issued.dueDate) : null,
      })
    : "";

  return (
    <div>
      <h1 className="page-title">Desk</h1>
      <p className="page-lede">
        Write the invoice in a sentence. A due date schedules in-app reminders. Inka does not email anyone.
      </p>
      <section className="kpi-row" aria-label="Books">
        <article className="kpi">
          <p className="kpi-label">Outstanding</p>
          <p className="kpi-value">
            <MoneyLines rows={stats.outstanding} />
          </p>
          <p className="kpi-note">{stats.outstanding.length === 0 ? "No open invoices" : "Still open"}</p>
        </article>
        <article className="kpi">
          <p className="kpi-label">Overdue</p>
          <p className="kpi-value numeric">{stats.overdue}</p>
          <p className="kpi-note">{stats.overdue === 0 ? "None past due" : "Open past the due date"}</p>
        </article>
        <article className="kpi">
          <p className="kpi-label">Paid this month</p>
          <p className="kpi-value">
            <MoneyLines rows={stats.paid} />
          </p>
          <p className="kpi-note">Recorded by you</p>
        </article>
        <article className="kpi">
          <p className="kpi-label">Chase next</p>
          <p className="kpi-value" style={{ fontSize: 20 }}>
            {stats.chase ? stats.chase.clientName : "—"}
          </p>
          <p className="kpi-note">
            {stats.chase
              ? `${stats.chase.number}${stats.chase.dueDate ? ` · due ${formatIsoDate(stats.chase.dueDate)}` : ""}`
              : "No one to chase"}
          </p>
        </article>
      </section>

      <div className="desk-grid" style={{ marginTop: 32 }}>
        <section>
          {history.length > 0 ? (
            <div className="transcript" aria-label="Conversation">
              {history.map((item) => (
                <p key={item.id} className={item.role === "user" ? "bubble bubble-user" : "bubble bubble-assistant"}>
                  {item.content}
                </p>
              ))}
            </div>
          ) : null}
          <form
            onSubmit={(event) => {
              event.preventDefault();
              submitCommand();
            }}
          >
            <label className="field">
              <span>Invoice line</span>
              <textarea
                name="command"
                value={command}
                rows={3}
                placeholder="Invoice Tunde $500 for logo design, due in 7 days"
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "command-error" : "command-hint"}
                onChange={(event) => setCommand(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
                    event.preventDefault();
                    event.currentTarget.form?.requestSubmit();
                  }
                }}
              />
              <p id="command-hint" className="hint">
                Ctrl Enter reads the line. Nothing is sent.
              </p>
              {error ? (
                <p id="command-error" className="error">
                  {error}
                </p>
              ) : null}
            </label>
            <div className="action-row" style={{ marginTop: 12 }}>
              <Button type="submit" size="lg" variant={draft || issued ? "secondary" : "primary"}>
                {draft ? "Read again" : "Read the line"}
              </Button>
              {message ? <p role="status">{message}</p> : null}
            </div>
          </form>
          <PaymentCard
            card={card}
            onConfirm={(invoice, preview, overpay) => void confirmPayment(invoice, preview, overpay)}
            onCancel={() => {
              setCard(null);
              setMessage("Cancelled. Nothing was recorded.");
            }}
            onPick={(invoice, preview) => setCard({ kind: "confirm", invoice, preview })}
            onFollowup={(invoiceId) => setCard({ kind: "followup", invoiceId })}
          />

          <div className="chip-row" style={{ marginTop: 16 }}>
            {starters.map((starter) => (
              <button key={starter} type="button" className="chip" onClick={() => setCommand(starter)}>
                {starter}
              </button>
            ))}
          </div>

          {reading && reading.kind !== "unclear" ? (
            <details className="tool-line" style={{ marginTop: 20 }} open>
              <summary>
                {reading.kind === "invoice" ? "Read the invoice line" : "Matched an open invoice"}
                <span className="badge badge-ok">Done</span>
              </summary>
              {reading.kind === "invoice" ? (
                <dl className="tool-fields">
                  <dt>Client</dt>
                  <dd>{reading.draft.clientName}</dd>
                  <dt>Work</dt>
                  <dd>{reading.draft.description}</dd>
                  <dt>Amount</dt>
                  <dd className="numeric">
                    {formatMinorUnits(reading.draft.unitPriceMinor, reading.draft.currency)}
                  </dd>
                  <dt>Due</dt>
                  <dd>{reading.draft.dueInDays ? `In ${reading.draft.dueInDays} days` : "No due date"}</dd>
                </dl>
              ) : (
                <p className="page-lede">{reading.clientName} · {reading.portion}</p>
              )}
            </details>
          ) : null}

          <ReminderPanel />
        </section>

        <aside>
          {draft ? (
            <form
              className="panel"
              style={{ padding: 20 }}
              onSubmit={(event) => {
                event.preventDefault();
                approveDraft();
              }}
            >
              <p className="mono">Draft</p>
              <div className="field" style={{ marginTop: 16 }}>
                <label htmlFor="draft-client">Client</label>
                <input
                  id="draft-client"
                  value={draft.clientName}
                  autoComplete="name"
                  onChange={(event) => setDraft({ ...draft, clientName: event.target.value })}
                />
              </div>
              <div className="field" style={{ marginTop: 12 }}>
                <label htmlFor="draft-work">Work</label>
                <input
                  id="draft-work"
                  value={draft.description}
                  onChange={(event) => setDraft({ ...draft, description: event.target.value })}
                />
              </div>
              <div className="field" style={{ marginTop: 12 }}>
                <label htmlFor="draft-amount">Amount</label>
                <input
                  id="draft-amount"
                  inputMode="decimal"
                  value={draft.amount}
                  onChange={(event) => setDraft({ ...draft, amount: event.target.value })}
                />
              </div>
              <div className="field" style={{ marginTop: 12 }}>
                <label htmlFor="draft-currency">Currency</label>
                <select
                  id="draft-currency"
                  value={draft.currency}
                  onChange={(event) =>
                    setDraft({ ...draft, currency: event.target.value as Currency })
                  }
                >
                  {CURRENCIES.map((currency) => (
                    <option key={currency} value={currency}>
                      {currency}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field" style={{ marginTop: 12 }}>
                <label htmlFor="draft-qty">Quantity</label>
                <input
                  id="draft-qty"
                  inputMode="decimal"
                  value={draft.quantity}
                  onChange={(event) => setDraft({ ...draft, quantity: event.target.value })}
                />
              </div>
              <div className="field" style={{ marginTop: 12 }}>
                <label htmlFor="draft-due">Due in days</label>
                <input
                  id="draft-due"
                  inputMode="numeric"
                  value={draft.dueInDays}
                  onChange={(event) => setDraft({ ...draft, dueInDays: event.target.value })}
                />
                <p className="hint">Leave this empty if there is no due date.</p>
              </div>
              <div className="action-row" style={{ marginTop: 16 }}>
                <Button type="submit" size="lg">
                  Approve draft
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="lg"
                  onClick={() => {
                    setDraft(null);
                    setMessage("Dismissed. Nothing was saved.");
                  }}
                >
                  Dismiss
                </Button>
              </div>
            </form>
          ) : issued ? (
            <div className="panel" style={{ padding: 20 }}>
              <p className="mono">Issued</p>
              <h2 className="page-title" style={{ marginTop: 12 }}>
                {issued.clientName}
              </h2>
              <p className="page-lede">
                {issued.number} · {statusLabel(issued.status)} ·{" "}
                {formatMinorUnits(issued.totalMinor, issued.currency)}
              </p>
              <div className="chip-row" role="radiogroup" aria-label="Reminder tone" style={{ marginTop: 16 }}>
                {tones.map((item) => (
                  <label key={item} className={item === tone ? "chip chip-on" : "chip"}>
                    <input
                      className="sr-only"
                      type="radio"
                      name="tone"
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
                <textarea readOnly value={followup} rows={5} />
              </label>
              <div className="action-row" style={{ marginTop: 12 }}>
                <Button type="button" size="lg" onClick={() => void copyNote()}>
                  Copy note
                </Button>
                <Button href={`/app/invoices/${issued.id}`} variant="secondary" size="lg">
                  Open invoice
                </Button>
              </div>
              {copied ? <p role="status">{copied}</p> : null}
            </div>
          ) : (
            <div className="empty-state">
              <h2>The draft shows up here.</h2>
              <p className="page-lede">Read a line on the left. Approve and dismiss are not the same action.</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function PaymentCard({
  card,
  onConfirm,
  onCancel,
  onPick,
  onFollowup,
}: {
  card: AgentCard | null;
  onConfirm: (invoice: PayInvoice, preview: PayPreview, confirmOverpay: boolean) => void;
  onCancel: () => void;
  onPick: (invoice: PayInvoice, preview: PayPreview) => void;
  onFollowup: (invoiceId: string) => void;
}) {
  if (!card || card.kind === "message") return null;
  if (card.kind === "followup") {
    return (
      <div style={{ marginTop: 16 }}>
        <FollowupPanel invoiceId={card.invoiceId} />
      </div>
    );
  }
  if (card.kind === "followup-pick") {
    return (
      <div className="action-row" style={{ marginTop: 16 }}>
        {card.invoices.map((invoice) => (
          <Button key={invoice.id} type="button" variant="secondary" size="lg" onClick={() => onFollowup(invoice.id)}>
            {invoice.number}
          </Button>
        ))}
      </div>
    );
  }
  if (card.kind === "pick") {
    return (
      <div style={{ marginTop: 16 }}>
        <p>Which invoice?</p>
        <div className="action-row">
          {card.choices.map((choice) =>
            choice.result.ok && choice.result.preview ? (
              <Button
                key={choice.invoice.id}
                type="button"
                variant="secondary"
                size="lg"
                onClick={() => onPick(choice.invoice, choice.result.preview as PayPreview)}
              >
                {choice.invoice.number} · {choice.invoice.clientName}
              </Button>
            ) : (
              <p key={choice.invoice.id}>{choice.result.message}</p>
            ),
          )}
        </div>
      </div>
    );
  }
  const balance = formatMoney(Math.max(0, card.preview.balanceAfterMinor), card.invoice.currency);
  const amount = formatMoney(card.preview.amountMinor, card.invoice.currency);
  return (
    <section className="panel" style={{ marginTop: 16, padding: 20 }}>
      <p>
        {card.confirmOverpay
          ? `Record ${amount} anyway on ${card.invoice.number}? It is more than the open balance.`
          : `Record ${amount} payment on ${card.invoice.number}? Balance after: ${balance}`}
      </p>
      <div className="action-row" style={{ marginTop: 12 }}>
        <Button type="button" size="lg" onClick={() => onConfirm(card.invoice, card.preview, Boolean(card.confirmOverpay))}>
          Confirm
        </Button>
        <Button type="button" variant="ghost" size="lg" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </section>
  );
}

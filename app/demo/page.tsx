import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { Frame } from "@/components/frame";
import { SiteHeader } from "@/components/site-header";
import { formatIsoDate, todayIso } from "@/lib/dates";
import { DEMO_EMAIL, DEMO_USER_ID } from "@/lib/demo";
import { getDb } from "@/lib/db/client";
import { clients, followups, invoices, reminders, users } from "@/lib/db/schema";
import { formatMoney } from "@/lib/invoices/format-money";
import { statusLabel } from "@/lib/invoices/labels";
import { isInvoiceStatus, isOverdue } from "@/lib/invoices/status";
import { reminderSentence } from "@/lib/reminders/due";

export const dynamic = "force-dynamic";

export default async function DemoPage() {
  const today = todayIso();
  let rows: Array<{
    number: string;
    code: string;
    clientName: string;
    currency: string;
    total: number;
    paid: number;
    dueDate: string;
    status: string;
  }> = [];
  let reminder = "";
  let note = "";
  if (process.env.DATABASE_URL) {
    try {
      const db = getDb();
      const user = await db.select({ id: users.id }).from(users).where(eq(users.email, DEMO_EMAIL)).limit(1);
      if (user[0]?.id === DEMO_USER_ID) {
        const invoicesRows = await db
          .select({
            number: invoices.number,
            code: invoices.publicCode,
            currency: invoices.currency,
            total: invoices.total,
            paid: invoices.amountPaid,
            dueDate: invoices.dueDate,
            status: invoices.status,
            clientName: clients.name,
          })
          .from(invoices)
          .innerJoin(clients, eq(invoices.clientId, clients.id))
          .where(eq(invoices.userId, DEMO_USER_ID));
        rows = invoicesRows;
        const due = await db
          .select({
            number: invoices.number,
            clientName: clients.name,
            currency: invoices.currency,
            total: invoices.total,
            paid: invoices.amountPaid,
            dueDate: invoices.dueDate,
            status: invoices.status,
            scheduledFor: reminders.scheduledFor,
            snoozedUntil: reminders.snoozedUntil,
            dismissedAt: reminders.dismissedAt,
          })
          .from(reminders)
          .innerJoin(invoices, eq(reminders.invoiceId, invoices.id))
          .innerJoin(clients, eq(invoices.clientId, clients.id))
          .where(and(eq(reminders.userId, DEMO_USER_ID)));
        const first = due.find((item) => !item.dismissedAt && item.status !== "paid" && (item.snoozedUntil ?? item.scheduledFor) <= new Date());
        if (first) {
          reminder = reminderSentence({
            number: first.number,
            clientName: first.clientName,
            balanceLabel: formatMoney(first.total - first.paid, first.currency),
            dueDate: first.dueDate,
            today,
          });
        }
        const draft = await db
          .select({ message: followups.message })
          .from(followups)
          .innerJoin(invoices, eq(followups.invoiceId, invoices.id))
          .where(eq(invoices.userId, DEMO_USER_ID))
          .limit(1);
        note = draft[0]?.message ?? "";
      }
    } catch {
      rows = [];
    }
  }

  return (
    <>
      <Frame />
      <SiteHeader />
      <main id="main" tabIndex={-1} className="site" style={{ paddingBlock: "48px 96px" }}>
        <p className="badge badge-warn">Read-only demo</p>
        <h1 className="display two-tone" style={{ marginTop: 16 }}>
          Studio North. <span>Nothing here can be changed.</span>
        </h1>
        <p className="lede" style={{ marginTop: 16 }}>
          Two sample invoices, one reminder, and a follow-up you would copy yourself. Inka does not send it.
        </p>
        {rows.length === 0 ? (
          <p className="page-lede">The demo invoices are not loaded yet.</p>
        ) : (
          <ul style={{ margin: "32px 0 0", padding: 0, listStyle: "none" }}>
            {rows.map((invoice) => {
              const status = isInvoiceStatus(invoice.status) ? invoice.status : "sent";
              const overdue = isOverdue({ status, dueDate: invoice.dueDate }, today);
              return (
                <li key={invoice.code}>
                  <Link href={`/i/${invoice.code}`} className="row-link">
                    <strong>{invoice.clientName}</strong>
                    <span className="numeric">{formatMoney(invoice.total - invoice.paid, invoice.currency)} open</span>
                    <span className="row-meta">
                      {invoice.number} · due {formatIsoDate(invoice.dueDate)}
                    </span>
                    <span className={overdue ? "badge badge-danger" : "badge"}>{overdue ? "Overdue" : statusLabel(status)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        {reminder ? (
          <section style={{ marginTop: 32 }}>
            <h2 className="page-title">Reminder</h2>
            <p>{reminder}</p>
          </section>
        ) : null}
        {note ? (
          <section className="panel" style={{ marginTop: 24, padding: 20 }}>
            <h2 className="page-title">Follow-up draft</h2>
            <p className="page-lede">Inka never sends messages to your clients. You copy and send them yourself.</p>
            <p style={{ whiteSpace: "pre-wrap" }}>{note}</p>
          </section>
        ) : null}
      </main>
    </>
  );
}

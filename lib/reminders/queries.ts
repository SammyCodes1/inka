import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { clients, invoices, reminders } from "@/lib/db/schema";
import { formatMoney } from "@/lib/invoices/format-money";
import { isReminderDue, isReminderUnread, reminderSentence } from "@/lib/reminders/due";
import { todayInZone } from "@/lib/reminders/schedule";

export type DueReminder = {
  id: string;
  invoiceId: string;
  number: string;
  clientName: string;
  currency: string;
  openMinor: number;
  dueDate: string;
  sentence: string;
  read: boolean;
};

const openStatuses = ["draft", "sent", "partially_paid"] as const;

function asDate(value: Date | string | null): Date | null {
  if (!value) return null;
  return value instanceof Date ? value : new Date(value);
}

export async function listDueReminders(userId: string, now = new Date(), timeZone = "UTC"): Promise<DueReminder[]> {
  if (!userId) return [];
  const db = getDb();
  const rows = await db
    .select({
      id: reminders.id,
      invoiceId: reminders.invoiceId,
      scheduledFor: reminders.scheduledFor,
      snoozedUntil: reminders.snoozedUntil,
      dismissedAt: reminders.dismissedAt,
      readAt: reminders.readAt,
      status: invoices.status,
      number: invoices.number,
      currency: invoices.currency,
      total: invoices.total,
      amountPaid: invoices.amountPaid,
      dueDate: invoices.dueDate,
      clientName: clients.name,
    })
    .from(reminders)
    .innerJoin(invoices, eq(reminders.invoiceId, invoices.id))
    .innerJoin(clients, eq(invoices.clientId, clients.id))
    .where(
      and(
        eq(reminders.userId, userId),
        isNull(reminders.dismissedAt),
        sql`${invoices.status} in ('draft', 'sent', 'partially_paid')`,
        sql`coalesce(${reminders.snoozedUntil}, ${reminders.scheduledFor}) <= ${now}`,
      ),
    )
    .orderBy(desc(sql`coalesce(${reminders.snoozedUntil}, ${reminders.scheduledFor})`));

  const today = todayInZone(now, timeZone);
  return rows
    .filter((row) =>
      isReminderDue(
        {
          userId,
          scheduledFor: asDate(row.scheduledFor) ?? new Date(0),
          snoozedUntil: asDate(row.snoozedUntil),
          dismissedAt: asDate(row.dismissedAt),
          readAt: asDate(row.readAt),
          invoiceStatus: row.status,
        },
        now,
        userId,
      ),
    )
    .map((row) => {
      const openMinor = row.total - row.amountPaid;
      return {
        id: row.id,
        invoiceId: row.invoiceId,
        number: row.number,
        clientName: row.clientName,
        currency: row.currency,
        openMinor,
        dueDate: row.dueDate,
        sentence: reminderSentence({
          number: row.number,
          clientName: row.clientName,
          balanceLabel: formatMoney(openMinor, row.currency),
          dueDate: row.dueDate,
          today,
        }),
        read: row.readAt !== null,
      };
    });
}

export async function unreadReminderCount(userId: string, now = new Date()): Promise<number> {
  const db = getDb();
  const rows = await db
    .select({
      scheduledFor: reminders.scheduledFor,
      snoozedUntil: reminders.snoozedUntil,
      dismissedAt: reminders.dismissedAt,
      readAt: reminders.readAt,
      status: invoices.status,
    })
    .from(reminders)
    .innerJoin(invoices, eq(reminders.invoiceId, invoices.id))
    .where(and(eq(reminders.userId, userId), isNull(reminders.dismissedAt), isNull(reminders.readAt)));
  return rows.filter((row) =>
    isReminderUnread(
      {
        userId,
        scheduledFor: asDate(row.scheduledFor) ?? new Date(0),
        snoozedUntil: asDate(row.snoozedUntil),
        dismissedAt: asDate(row.dismissedAt),
        readAt: asDate(row.readAt),
        invoiceStatus: row.status,
      },
      now,
      userId,
    ),
  ).length;
}

export { openStatuses };

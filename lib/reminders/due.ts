export type DueReminderInput = {
  userId: string;
  scheduledFor: Date;
  snoozedUntil: Date | null;
  dismissedAt: Date | null;
  readAt: Date | null;
  invoiceStatus: string;
};

export function isReminderDue(reminder: DueReminderInput, now: Date, userId: string): boolean {
  if (reminder.userId !== userId) return false;
  if (reminder.dismissedAt) return false;
  if (reminder.invoiceStatus === "paid" || reminder.invoiceStatus === "cancelled") return false;
  const when = reminder.snoozedUntil ?? reminder.scheduledFor;
  return when.getTime() <= now.getTime();
}

export function isReminderUnread(reminder: DueReminderInput, now: Date, userId: string): boolean {
  return isReminderDue(reminder, now, userId) && reminder.readAt === null;
}

export function civilDayDelta(dueDate: string, today: string): number {
  const due = Date.parse(`${dueDate}T00:00:00Z`);
  const current = Date.parse(`${today}T00:00:00Z`);
  return Math.round((due - current) / 86_400_000);
}

export function reminderSentence(input: {
  number: string;
  clientName: string;
  balanceLabel: string;
  dueDate: string;
  today: string;
}): string {
  const delta = civilDayDelta(input.dueDate, input.today);
  let when = `was due ${Math.abs(delta)} days ago`;
  if (delta === 0) when = "is due today";
  else if (delta === 1) when = "is due tomorrow";
  else if (delta > 1) when = `is due in ${delta} days`;
  else if (delta === -1) when = "was due yesterday";
  return `${input.number} for ${input.clientName} (${input.balanceLabel}) ${when}.`;
}

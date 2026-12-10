export type ReminderKind = "before_due" | "on_due" | "overdue";

export type ReminderSlot = {
  kind: ReminderKind;
  scheduledFor: string;
};

export function reminderSchedule(dueDate: string): ReminderSlot[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
    throw new Error("dueDate must be YYYY-MM-DD");
  }
  // TODO: schedule before-due, on-due, and overdue reminders in the user's timezone.
  return [];
}

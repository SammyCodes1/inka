import { addIsoDays } from "@/lib/dates";

export type ReminderKind = "before_due" | "on_due" | "overdue";

export type ReminderOffset = {
  kind: ReminderKind;
  daysFromDue: number;
};

export const REMINDER_OFFSETS: readonly ReminderOffset[] = [
  { kind: "before_due", daysFromDue: -2 },
  { kind: "on_due", daysFromDue: 0 },
  { kind: "overdue", daysFromDue: 3 },
  { kind: "overdue", daysFromDue: 7 },
];

export type ReminderSlot = {
  kind: ReminderKind;
  dueOn: string;
};

export function reminderSchedule(dueDate: string): ReminderSlot[] {
  return REMINDER_OFFSETS.map((offset) => ({
    kind: offset.kind,
    dueOn: addIsoDays(dueDate, offset.daysFromDue),
  }));
}

export function zonedDateTime(
  isoDate: string,
  hour: number,
  minute: number,
  timeZone: string,
): Date {
  const [year, month, day] = isoDate.split("-").map(Number);
  const wall = Date.UTC(year, month - 1, day, hour, minute, 0);
  let instant = new Date(wall - zoneOffsetMs(new Date(wall), timeZone));
  instant = new Date(wall - zoneOffsetMs(instant, timeZone));
  return instant;
}

function zoneOffsetMs(instant: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(instant);
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? "0";
  let hour = Number(value("hour"));
  if (hour === 24) hour = 0;
  const asUtc = Date.UTC(
    Number(value("year")),
    Number(value("month")) - 1,
    Number(value("day")),
    hour,
    Number(value("minute")),
    Number(value("second")),
  );
  return asUtc - instant.getTime();
}

export function reminderInstants(
  dueDate: string,
  timeZone: string,
): Array<{ kind: ReminderKind; scheduledFor: Date }> {
  return reminderSchedule(dueDate).map((slot) => ({
    kind: slot.kind,
    scheduledFor: zonedDateTime(slot.dueOn, 9, 0, timeZone),
  }));
}

export function todayInZone(now: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

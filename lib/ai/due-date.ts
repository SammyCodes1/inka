import { addIsoDays } from "@/lib/dates";

const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] as const;

export function resolveDueDate(text: string, today: string): string | null {
  const line = text.toLowerCase();
  const inDays = line.match(/\bin\s+(\d+)\s+days?\b/);
  if (inDays) return addIsoDays(today, Number(inDays[1]));
  if (/\bend of (?:the )?month\b/.test(line)) {
    const [year, month] = today.split("-").map(Number);
    const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
    return `${today.slice(0, 8)}${String(last).padStart(2, "0")}`;
  }
  const weekday = line.match(/\bnext\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/);
  if (!weekday) return null;
  const target = WEEKDAYS.indexOf(weekday[1] as (typeof WEEKDAYS)[number]);
  const current = new Date(`${today}T00:00:00Z`).getUTCDay();
  const delta = (target - current + 7) % 7 || 7;
  return addIsoDays(today, delta);
}

export function amountIsInText(text: string, minor: number): boolean {
  if (!Number.isSafeInteger(minor) || minor < 0) return false;
  const whole = Math.trunc(minor / 100);
  const fraction = String(minor % 100).padStart(2, "0");
  const withoutDates = text.toLowerCase().replace(/\bin\s+\d+\s+days?\b/g, " ");
  const compact = withoutDates.replace(/[, ]/g, "");
  if (compact.includes(`${whole}.${fraction}`) || compact.includes(`${whole}${fraction}`)) return true;
  const thousands = whole % 1000 === 0 && whole >= 1000 ? `${whole / 1000}k` : "";
  if (thousands && compact.includes(thousands)) return true;
  return new RegExp(`(?:^|\\D)${whole}(?:\\.0{1,2})?(?!\\d)`).test(withoutDates);
}

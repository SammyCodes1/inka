const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function assertIsoDate(iso: string): string {
  if (!ISO_DATE.test(iso)) {
    throw new Error("Date must be YYYY-MM-DD");
  }
  return iso;
}

export function todayIso(now = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function addIsoDays(iso: string, days: number): string {
  assertIsoDate(iso);
  if (!Number.isInteger(days)) {
    throw new Error("Days must be an integer");
  }
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

export function formatIsoDate(iso: string): string {
  assertIsoDate(iso);
  const [year, month, day] = iso.split("-").map(Number);
  return `${MONTHS[month - 1]} ${day}, ${year}`;
}

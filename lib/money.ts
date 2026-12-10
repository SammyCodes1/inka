const MINOR_DIGITS = 2;

export function toMinorUnits(amount: string): number {
  const trimmed = amount.trim();
  if (!/^\d+(\.\d+)?$/.test(trimmed)) {
    throw new Error("Amount must be a positive decimal string");
  }
  const [whole, fraction = ""] = trimmed.split(".");
  if (fraction.length > MINOR_DIGITS) {
    throw new Error("Amount has more than 2 decimal places");
  }
  const minor =
    Number(whole) * 100 + Number((fraction + "00").slice(0, MINOR_DIGITS));
  if (!Number.isSafeInteger(minor)) {
    throw new Error("Amount is too large");
  }
  return minor;
}

export function formatMinorUnits(minor: number, currency: string): string {
  if (!Number.isSafeInteger(minor)) {
    throw new Error("Minor units must be a safe integer");
  }
  const sign = minor < 0 ? "-" : "";
  const absolute = Math.abs(minor);
  const whole = Math.trunc(absolute / 100);
  const fraction = String(absolute % 100).padStart(2, "0");
  return `${sign}${whole}.${fraction} ${currency}`;
}

import type { Currency } from "@/lib/currencies";
import { isCurrency } from "@/lib/currencies";
import { toMinorUnits } from "@/lib/money";
import type { PaymentPortion } from "@/lib/invoices/payment-math";

export type PaymentCommand = {
  invoiceRef?: string;
  clientName?: string;
  portion: PaymentPortion;
  amountMinor?: number;
  currency?: Currency;
};

const CODES = "USD|EUR|GBP|NGN|GHS|KES|ZAR|INR|CAD|AUD";
const SYMBOLS: Record<string, Currency> = {
  $: "USD",
  "€": "EUR",
  "£": "GBP",
  "₦": "NGN",
  "₹": "INR",
  "GH₵": "GHS",
  "₵": "GHS",
  KSh: "KES",
  R: "ZAR",
  C$: "CAD",
  A$: "AUD",
};

export function parsePaymentCommand(input: string): PaymentCommand | null {
  const text = input.trim().replace(/\s+/g, " ");
  const match = text.match(/^(.+?)\s+paid\s+(.+)$/i);
  if (!match) return null;
  const who = match[1].trim();
  const tail = match[2].trim();
  const invoiceRef = /^INV-\d+$/i.test(who) ? who.toUpperCase() : undefined;
  const clientName = invoiceRef ? undefined : who;
  if (!invoiceRef && !clientName) return null;

  if (/^(half)$/i.test(tail)) {
    return { invoiceRef, clientName, portion: "half" };
  }
  if (/^(in full|full)$/i.test(tail)) {
    return { invoiceRef, clientName, portion: "full" };
  }

  const amount = tail.match(
    new RegExp(
      `^(?:(${CODES})\\s+)?(GH₵|C\\$|A\\$|KSh|₵|\\$|€|£|₦|₹|R)?\\s*(\\d+(?:\\.\\d{1,2})?k?)\\s*(?:(${CODES}))?$`,
      "i",
    ),
  );
  if (!amount) return null;
  const [, leading, symbol, raw, trailing] = amount;
  const codes = [leading, trailing]
    .map((code) => code?.toUpperCase())
    .filter((code): code is string => Boolean(code));
  const fromSymbol = symbol ? SYMBOLS[symbol] : undefined;
  const unique = new Set<string>(codes);
  if (fromSymbol) unique.add(fromSymbol);
  if (unique.size > 1) return null;
  for (const code of unique) {
    if (!isCurrency(code)) return null;
  }
  const minor = amountToMinor(raw);
  if (minor === null || minor <= 0) return null;
  const currency = unique.size === 1 ? ([...unique][0] as Currency) : undefined;
  return { invoiceRef, clientName, portion: "amount", amountMinor: minor, currency };
}

function amountToMinor(raw: string): number | null {
  const thousands = raw.match(/^(\d+(?:\.\d{1,2})?)k$/i);
  try {
    if (!thousands) return toMinorUnits(raw);
    const scaled = toMinorUnits(thousands[1]) * 1000;
    return Number.isSafeInteger(scaled) ? scaled : null;
  } catch {
    return null;
  }
}

export function parseFollowupCommand(input: string): { clientName?: string; invoiceRef?: string } | null {
  const match = input.trim().match(/^draft(?:\s+a)?\s+follow-?up\s+for\s+(.+)$/i);
  if (!match) return null;
  const who = match[1].trim();
  if (/^INV-\d+$/i.test(who)) return { invoiceRef: who.toUpperCase() };
  if (!who) return null;
  return { clientName: who };
}

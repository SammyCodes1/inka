import { isCurrency, type Currency } from "@/lib/currencies";
import { toMinorUnits } from "@/lib/money";
import { invoiceDraftSchema, type InvoiceDraft } from "@/lib/ai/schemas";

const EXAMPLE =
  "Write it as: Invoice Tunde $500 for logo design, due in 7 days. Or: Tunde paid half.";

const CODES = "USD|EUR|GBP|NGN|GHS|KES|ZAR|INR|CAD|AUD";
const SYMBOLS = "GH₵|C\\$|A\\$|KSh|₵|\\$|€|£|₦|₹|R";

const symbolCurrency: Record<string, Currency> = {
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

export type PaymentRead = {
  kind: "payment";
  clientName: string;
  portion: "half" | "full" | "amount";
  amountMinor?: number;
  currency?: Currency;
};

export type Interpretation =
  | { kind: "invoice"; draft: InvoiceDraft }
  | PaymentRead
  | { kind: "unclear"; message: string };

function clean(input: string): string {
  return input.trim().replace(/\s+/g, " ");
}

function asCurrency(value: string | undefined): Currency | undefined {
  if (!value) return undefined;
  const code = value.toUpperCase();
  return isCurrency(code) ? code : undefined;
}

function resolveCurrency(
  symbol: string | undefined,
  codes: Array<string | undefined>,
  fallback?: Currency,
): Currency | "conflict" | "missing" {
  const fromCodes = codes.map(asCurrency).filter((code): code is Currency => Boolean(code));
  const fromSymbol = symbol ? symbolCurrency[symbol] : undefined;
  const chosen = new Set<Currency>(fromCodes);
  if (fromSymbol) chosen.add(fromSymbol);
  if (chosen.size > 1) return "conflict";
  if (chosen.size === 1) return [...chosen][0];
  return fallback ?? "missing";
}

function readAmount(amount: string): number | "invalid" {
  try {
    return toMinorUnits(amount);
  } catch {
    return "invalid";
  }
}

export function interpretCommand(
  input: string,
  fallbackCurrency: Currency = "USD",
): Interpretation {
  const text = clean(input);
  if (!text) {
    return { kind: "unclear", message: "Type an invoice in plain language." };
  }

  if (/^invoice\b/i.test(text)) {
    return readInvoice(text, fallbackCurrency);
  }
  if (/\bpaid\b/i.test(text)) {
    return readPayment(text);
  }
  return { kind: "unclear", message: EXAMPLE };
}

function readInvoice(text: string, fallbackCurrency: Currency): Interpretation {
  const match = text.match(
    new RegExp(
      `^invoice\\s+(.+?)\\s+(?:(${CODES})\\s+)?(${SYMBOLS})?\\s*(\\d+(?:\\.\\d{1,2})?)\\s*(?:(${CODES})\\s+)?for\\s+(.+?)(?:\\s*,?\\s*due\\s+in\\s+(\\d+)\\s+days?)?$`,
      "i",
    ),
  );
  if (!match) {
    return { kind: "unclear", message: EXAMPLE };
  }
  const [, rawName, leadingCode, symbol, amount, trailingCode, rawDescription, rawDays] = match;
  const currency = resolveCurrency(symbol, [leadingCode, trailingCode], fallbackCurrency);
  if (currency === "conflict") {
    return {
      kind: "unclear",
      message: "The symbol and the currency code disagree. Use one of them.",
    };
  }
  if (currency === "missing") {
    return { kind: "unclear", message: EXAMPLE };
  }
  const unitPriceMinor = readAmount(amount);
  if (unitPriceMinor === "invalid") {
    return {
      kind: "unclear",
      message: "Write the amount as 500 or 500.50, with at most 2 decimal places.",
    };
  }
  const dueInDays = rawDays ? Number(rawDays) : undefined;
  const draft = {
    clientName: rawName.trim(),
    currency,
    description: rawDescription.trim().replace(/[.\s]+$/, ""),
    quantity: "1",
    unitPriceMinor,
    dueInDays,
  };
  const parsed = invoiceDraftSchema.safeParse(draft);
  if (!parsed.success) {
    return {
      kind: "unclear",
      message: dueInDays === 0 ? "Due in days has to be at least 1." : EXAMPLE,
    };
  }
  return { kind: "invoice", draft: parsed.data };
}

function readPayment(text: string): Interpretation {
  const match = text.match(
    new RegExp(
      `^(.+?)\\s+paid\\s+(?:(half)|(in full|full)|(?:(${CODES})\\s+)?(${SYMBOLS})?\\s*(\\d+(?:\\.\\d{1,2})?)\\s*(?:(${CODES}))?)$`,
      "i",
    ),
  );
  if (!match) {
    return { kind: "unclear", message: EXAMPLE };
  }
  const [, rawName, half, full, leadingCode, symbol, amount, trailingCode] = match;
  const clientName = rawName.trim();
  if (!clientName || /^invoice$/i.test(clientName)) {
    return { kind: "unclear", message: EXAMPLE };
  }
  if (half) {
    return { kind: "payment", clientName, portion: "half" };
  }
  if (full) {
    return { kind: "payment", clientName, portion: "full" };
  }
  const currency = resolveCurrency(symbol, [leadingCode, trailingCode]);
  if (currency === "conflict") {
    return {
      kind: "unclear",
      message: "The symbol and the currency code disagree. Use one of them.",
    };
  }
  const amountMinor = readAmount(amount);
  if (amountMinor === "invalid" || amountMinor === 0) {
    return {
      kind: "unclear",
      message: "Write the payment as 250 or 250.00, with at most 2 decimal places.",
    };
  }
  return {
    kind: "payment",
    clientName,
    portion: "amount",
    amountMinor,
    currency: currency === "missing" ? undefined : currency,
  };
}

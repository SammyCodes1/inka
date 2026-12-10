export const CURRENCIES = [
  "USD",
  "EUR",
  "GBP",
  "NGN",
  "GHS",
  "KES",
  "ZAR",
  "INR",
  "CAD",
  "AUD",
] as const;

export type Currency = (typeof CURRENCIES)[number];

const currencySet: ReadonlySet<string> = new Set(CURRENCIES);

export function isCurrency(value: string): value is Currency {
  return currencySet.has(value);
}

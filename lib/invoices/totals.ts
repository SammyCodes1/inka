import { toMinorUnits } from "@/lib/money";

export function lineTotal(quantity: string, unitPriceMinor: number): number {
  if (!Number.isSafeInteger(unitPriceMinor)) {
    throw new Error("Unit price must be integer minor units");
  }
  const quantityHundredths = toMinorUnits(quantity);
  const product = quantityHundredths * unitPriceMinor;
  if (!Number.isSafeInteger(product)) {
    throw new Error("Line total is too large");
  }
  return Math.round(product / 100);
}

export function sumMinor(amounts: number[]): number {
  return amounts.reduce((total, amount) => {
    if (!Number.isSafeInteger(amount)) {
      throw new Error("Amounts must be integer minor units");
    }
    const next = total + amount;
    if (!Number.isSafeInteger(next)) {
      throw new Error("Total is too large");
    }
    return next;
  }, 0);
}

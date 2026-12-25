/**
 * Format integer paise as INR string (e.g. 129900 -> "₹1,299").
 * Strictly avoids floating-point currency math.
 */
export function formatPaiseToInr(paise: number): string {
  const safe = Math.trunc(Number.isFinite(paise) ? paise : 0);
  const sign = safe < 0 ? "-" : "";
  const abs = Math.abs(safe);
  const rupees = Math.floor(abs / 100);
  const rem = abs % 100;
  const formatted = rupees.toLocaleString("en-IN");
  return rem === 0
    ? `${sign}₹${formatted}`
    : `${sign}₹${formatted}.${String(rem).padStart(2, "0")}`;
}

/**
 * Parse a Rupee input string (e.g. "499.50") to integer paise (49950).
 */
export function parseInrToPaise(input: string): number | null {
  const cleaned = input.replace(/[₹,\s]/g, "").trim();
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    return null;
  }
  const [rupeePart, paisePart = ""] = cleaned.split(".");
  const rupees = Number.parseInt(rupeePart, 10);
  const paise = Number.parseInt(paisePart.padEnd(2, "0"), 10);
  if (!Number.isSafeInteger(rupees) || !Number.isSafeInteger(paise)) {
    return null;
  }
  return rupees * 100 + paise;
}

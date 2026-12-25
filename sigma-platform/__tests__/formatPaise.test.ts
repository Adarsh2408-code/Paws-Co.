import { formatPaise, parseRupeesToPaise } from "../theme/tokens";

describe("formatPaise", () => {
  it("formats zero paise cleanly", () => {
    expect(formatPaise(0)).toBe("₹0");
  });

  it("formats whole rupee amounts without trailing decimals", () => {
    expect(formatPaise(49900)).toBe("₹499");
    expect(formatPaise(300000)).toBe("₹3,000");
  });

  it("formats fractional paise with two digits", () => {
    expect(formatPaise(149950)).toBe("₹1,499.50");
    expect(formatPaise(9905)).toBe("₹99.05");
  });

  it("formats large Indian numbering system values", () => {
    expect(formatPaise(123456700)).toBe("₹12,34,567");
    expect(formatPaise(10000050)).toBe("₹1,00,000.50");
  });

  it("handles negative amounts and non-finite inputs safely", () => {
    expect(formatPaise(-50000)).toBe("-₹500");
    expect(formatPaise(Number.NaN)).toBe("₹0");
  });

  it("parses INR strings to exact integer paise without float drift", () => {
    expect(parseRupeesToPaise("19.99")).toBe(1999);
    expect(parseRupeesToPaise("₹1,499.5")).toBe(149950);
    expect(parseRupeesToPaise("invalid")).toBeNull();
    expect(parseRupeesToPaise("")).toBeNull();
  });
});

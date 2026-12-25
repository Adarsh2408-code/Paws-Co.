import { formatPaise } from '../theme/tokens';

describe('formatPaise', () => {
  it('formats integer rupee amounts', () => {
    expect(formatPaise(159900)).toBe('₹1,599');
    expect(formatPaise(50000)).toBe('₹500');
  });

  it('rounds paise values to nearest rupee', () => {
    expect(formatPaise(159949)).toBe('₹1,599');
    expect(formatPaise(159950)).toBe('₹1,600');
  });

  it('formats zero and non-finite numbers safely', () => {
    expect(formatPaise(0)).toBe('₹0');
    expect(formatPaise(Number.NaN)).toBe('₹0');
  });

  it('formats large INR amounts with Indian grouping', () => {
    expect(formatPaise(12500000)).toBe('₹1,25,000');
    expect(formatPaise(1000000000)).toBe('₹1,00,00,000');
  });
});

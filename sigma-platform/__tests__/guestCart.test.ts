import type { GuestCartItem } from '../types/marketplace';

function mergeGuestItems(existing: GuestCartItem[], incoming: GuestCartItem[]): GuestCartItem[] {
  const result = [...existing];
  for (const item of incoming) {
    const idx = result.findIndex(
      (i) => i.productId === item.productId && (i.variantId ?? null) === (item.variantId ?? null),
    );
    if (idx >= 0) {
      result[idx] = {
        ...result[idx],
        quantity: Math.min(99, result[idx].quantity + item.quantity),
      };
    } else {
      result.push({
        ...item,
        quantity: Math.max(1, Math.min(99, item.quantity)),
      });
    }
  }
  return result;
}

describe('guest cart merging', () => {
  it('merges duplicate product variants and clamps quantity', () => {
    const existing: GuestCartItem[] = [
      { productId: 'p1', variantId: 'v1', title: 'Dog Food 1kg', unitPricePaise: 50000, quantity: 2 },
    ];
    const incoming: GuestCartItem[] = [
      { productId: 'p1', variantId: 'v1', title: 'Dog Food 1kg', unitPricePaise: 50000, quantity: 3 },
      { productId: 'p1', variantId: 'v2', title: 'Dog Food 5kg', unitPricePaise: 180000, quantity: 1 },
    ];
    const merged = mergeGuestItems(existing, incoming);
    expect(merged).toHaveLength(2);
    expect(merged[0].quantity).toBe(5);
    expect(merged[1].quantity).toBe(1);
  });

  it('clamps quantity at 99 on merge overflow', () => {
    const existing: GuestCartItem[] = [
      { productId: 'p1', variantId: null, title: 'Treat Pack', unitPricePaise: 10000, quantity: 95 },
    ];
    const incoming: GuestCartItem[] = [
      { productId: 'p1', variantId: null, title: 'Treat Pack', unitPricePaise: 10000, quantity: 10 },
    ];
    const merged = mergeGuestItems(existing, incoming);
    expect(merged[0].quantity).toBe(99);
  });
});

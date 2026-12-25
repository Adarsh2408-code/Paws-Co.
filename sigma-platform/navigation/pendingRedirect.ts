export interface PendingCheckoutRedirect {
  couponCode?: string;
}

let pendingCheckout: PendingCheckoutRedirect | null = null;

export function setPendingCheckoutRedirect(target: PendingCheckoutRedirect | null): void {
  pendingCheckout = target;
}

export function consumePendingCheckoutRedirect(): PendingCheckoutRedirect | null {
  const value = pendingCheckout;
  pendingCheckout = null;
  return value;
}

import type { CartItem } from './schemas';

export function getCartItemCount(items: readonly CartItem[]): number {
  return items.reduce((count, item) => count + item.quantity, 0);
}

export function getCartTotal(items: readonly CartItem[]): number {
  const totalInCents = items.reduce(
    (total, item) => total + Math.round(item.product.price * 100) * item.quantity,
    0
  );
  return totalInCents / 100;
}

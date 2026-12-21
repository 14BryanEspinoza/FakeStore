import type { CartItem, Product } from './schemas';

export function addProductToCart(items: readonly CartItem[], product: Product): CartItem[] {
  const existing = items.find((item) => item.product.id === product.id);

  if (!existing) return [...items, { product, quantity: 1 }];

  return items.map((item) =>
    item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
  );
}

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

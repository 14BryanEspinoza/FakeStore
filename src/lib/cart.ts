import type { CartItem, Product } from './schemas';

export const CART_MAX_QUANTITY = 99;

export function addProductToCart(items: readonly CartItem[], product: Product): CartItem[] {
  const existing = items.find((item) => item.product.id === product.id);

  if (!existing) return [...items, { product, quantity: 1 }];

  return items.map((item) =>
    item.product.id === product.id
      ? { ...item, quantity: Math.min(item.quantity + 1, CART_MAX_QUANTITY) }
      : item
  );
}

export function setCartItemQuantity(
  items: readonly CartItem[],
  productId: number,
  quantity: number
): CartItem[] {
  if (!Number.isFinite(quantity)) return [...items];

  const clamped = Math.min(Math.max(Math.trunc(quantity), 1), CART_MAX_QUANTITY);

  return items.map((item) =>
    item.product.id === productId ? { ...item, quantity: clamped } : item
  );
}

export function removeProductFromCart(items: readonly CartItem[], productId: number): CartItem[] {
  return items.filter((item) => item.product.id !== productId);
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

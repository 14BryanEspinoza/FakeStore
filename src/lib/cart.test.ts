import { describe, expect, it } from 'vitest';
import productFixture from './__fixtures__/product.json';
import { getCartItemCount, getCartTotal } from './cart';
import { productSchema, type CartItem } from './schemas';

const product = productSchema.parse(productFixture);

describe('cart helpers', () => {
  it('returns zero for an empty cart', () => {
    expect(getCartItemCount([])).toBe(0);
    expect(getCartTotal([])).toBe(0);
  });

  it('sums quantities and totals without floating point drift', () => {
    const expensiveProduct = productSchema.parse({ ...productFixture, id: 5, price: 695 });
    const items: CartItem[] = [
      { product, quantity: 2 },
      { product: expensiveProduct, quantity: 1 },
    ];

    expect(getCartItemCount(items)).toBe(3);
    expect(getCartTotal(items)).toBe(914.9);
  });

  it('calculates cents-based totals for fractional prices', () => {
    const cheapProduct = productSchema.parse({ ...productFixture, id: 7, price: 19.99 });
    const items: CartItem[] = [{ product: cheapProduct, quantity: 3 }];

    expect(getCartItemCount(items)).toBe(3);
    expect(getCartTotal(items)).toBe(59.97);
  });
});

import { describe, expect, it } from 'vitest';
import productFixture from './__fixtures__/product.json';
import {
  addProductToCart,
  CART_MAX_QUANTITY,
  getCartItemCount,
  getCartTotal,
  removeProductFromCart,
  setCartItemQuantity,
} from './cart';
import { productSchema, type CartItem } from './schemas';

const product = productSchema.parse(productFixture);

describe('cart helpers', () => {
  it('adds products and increments existing quantities without mutating the input', () => {
    const items = addProductToCart([], product);
    expect(items).toEqual([{ product, quantity: 1 }]);

    const updated = addProductToCart(items, product);
    expect(updated).toEqual([{ product, quantity: 2 }]);
    expect(items).toEqual([{ product, quantity: 1 }]);

    const otherProduct = productSchema.parse({ ...productFixture, id: 2, price: 22.3 });
    const withOther = addProductToCart(updated, otherProduct);
    expect(withOther).toEqual([
      { product, quantity: 2 },
      { product: otherProduct, quantity: 1 },
    ]);
    expect(withOther).not.toBe(updated);
  });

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

  it('clamps quantities between 1 and the maximum when setting them', () => {
    const items: CartItem[] = [{ product, quantity: 2 }];

    expect(setCartItemQuantity(items, product.id, 0)).toEqual([{ product, quantity: 1 }]);
    expect(setCartItemQuantity(items, product.id, -5)).toEqual([{ product, quantity: 1 }]);
    expect(setCartItemQuantity(items, product.id, 3.9)).toEqual([{ product, quantity: 3 }]);
    expect(setCartItemQuantity(items, product.id, 500)).toEqual([
      { product, quantity: CART_MAX_QUANTITY },
    ]);
    expect(setCartItemQuantity(items, 999, 4)).toEqual(items);
    expect(items).toEqual([{ product, quantity: 2 }]);
  });

  it('caps additions at the maximum quantity', () => {
    const items: CartItem[] = [{ product, quantity: CART_MAX_QUANTITY }];

    expect(addProductToCart(items, product)).toEqual([{ product, quantity: CART_MAX_QUANTITY }]);
  });

  it('removes products by id without mutating the input', () => {
    const otherProduct = productSchema.parse({ ...productFixture, id: 2 });
    const items: CartItem[] = [
      { product, quantity: 1 },
      { product: otherProduct, quantity: 3 },
    ];

    expect(removeProductFromCart(items, product.id)).toEqual([
      { product: otherProduct, quantity: 3 },
    ]);
    expect(removeProductFromCart(items, 999)).toEqual(items);
    expect(items).toHaveLength(2);
  });
});

import { describe, expect, it } from 'vitest';
import productFixture from '../lib/__fixtures__/product.json';
import { CART_MAX_QUANTITY } from '../lib/cart';
import { productSchema, type CartItem } from '../lib/schemas';
import { cartReducer, initialCartState } from './cartReducer';

const product = productSchema.parse(productFixture);
const secondProduct = productSchema.parse({
  ...productFixture,
  id: 2,
  title: 'Mens Cotton Jacket',
});

describe('cartReducer', () => {
  it('adds products and announces the updated cart count', () => {
    const first = cartReducer(initialCartState, { type: 'add', product });

    expect(first.items).toEqual([{ product, quantity: 1 }]);
    expect(first.announcement).toBe(
      'Fjallraven - Foldsack No. 1 Backpack, Fits 15 Laptops agregado al carrito. Tienes 1 producto en el carrito.'
    );

    const second = cartReducer(first, { type: 'add', product });
    expect(second.items).toEqual([{ product, quantity: 2 }]);
    expect(second.announcement).toBe(
      'Fjallraven - Foldsack No. 1 Backpack, Fits 15 Laptops agregado al carrito. Tienes 2 productos en el carrito.'
    );

    const withSecondProduct = cartReducer(second, { type: 'add', product: secondProduct });
    expect(withSecondProduct.items).toEqual([
      { product, quantity: 2 },
      { product: secondProduct, quantity: 1 },
    ]);
  });

  it('increments and decrements quantities within limits', () => {
    const state = { items: [{ product, quantity: 1 }], announcement: '' };

    expect(cartReducer(state, { type: 'decrement', productId: product.id })).toBe(state);

    const incremented = cartReducer(state, { type: 'increment', productId: product.id });
    expect(incremented.items).toEqual([{ product, quantity: 2 }]);
    expect(incremented.announcement).toBe(
      'Fjallraven - Foldsack No. 1 Backpack, Fits 15 Laptops: cantidad actualizada a 2.'
    );

    const decremented = cartReducer(incremented, { type: 'decrement', productId: product.id });
    expect(decremented.items).toEqual([{ product, quantity: 1 }]);

    const empty = cartReducer(initialCartState, { type: 'increment', productId: product.id });
    expect(empty).toBe(initialCartState);
  });

  it('caps increments at the maximum quantity with an announcement', () => {
    const items: CartItem[] = [{ product, quantity: CART_MAX_QUANTITY }];
    const state = { items, announcement: '' };

    const result = cartReducer(state, { type: 'increment', productId: product.id });
    expect(result.items).toEqual(items);
    expect(result.announcement).toBe(
      `Puedes agregar hasta ${CART_MAX_QUANTITY} unidades de ${product.title}.`
    );
  });

  it('removes items and announces it', () => {
    const state = {
      items: [
        { product, quantity: 1 },
        { product: secondProduct, quantity: 2 },
      ],
      announcement: '',
    };

    const result = cartReducer(state, { type: 'remove', productId: product.id });
    expect(result.items).toEqual([{ product: secondProduct, quantity: 2 }]);
    expect(result.announcement).toBe(
      'Fjallraven - Foldsack No. 1 Backpack, Fits 15 Laptops eliminado del carrito.'
    );

    expect(cartReducer(state, { type: 'remove', productId: 999 })).toBe(state);
  });

  it('clears the cart and keeps state when it is already empty', () => {
    const state = { items: [{ product, quantity: 1 }], announcement: '' };

    const cleared = cartReducer(state, { type: 'clear' });
    expect(cleared.items).toEqual([]);
    expect(cleared.announcement).toBe('Carrito vaciado.');

    expect(cartReducer(initialCartState, { type: 'clear' })).toBe(initialCartState);
  });

  it('completes a simulated checkout by clearing items and announcing the total', () => {
    const state = { items: [{ product, quantity: 2 }], announcement: '' };

    const result = cartReducer(state, { type: 'checkout', total: 219.9 });
    expect(result.items).toEqual([]);
    expect(result.announcement).toBe(
      'Compra simulada confirmada por $219.90. Gracias por tu preferencia.'
    );
  });

  it('hydrates items from storage without changing the last announcement', () => {
    const state = { items: [{ product, quantity: 1 }], announcement: 'Anterior' };
    const items: CartItem[] = [{ product: secondProduct, quantity: 4 }];

    expect(cartReducer(state, { type: 'hydrate', items })).toEqual({
      items,
      announcement: 'Anterior',
    });
  });
});

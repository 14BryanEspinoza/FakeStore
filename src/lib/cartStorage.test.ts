import { describe, expect, it } from 'vitest';
import productFixture from './__fixtures__/product.json';
import { CART_MAX_QUANTITY } from './cart';
import { CART_STORAGE_KEY, readStoredCart, writeStoredCart } from './cartStorage';
import { productSchema, type CartItem } from './schemas';
import { createMemoryStorage, createThrowingStorage } from '../test/memoryStorage';

const product = productSchema.parse(productFixture);
const validItems: CartItem[] = [{ product, quantity: 2 }];

describe('cart storage', () => {
  it('returns an empty cart when nothing is stored', () => {
    expect(readStoredCart(createMemoryStorage())).toEqual([]);
    expect(readStoredCart(null)).toEqual([]);
  });

  it('writes and reads valid cart items', () => {
    const storage = createMemoryStorage();

    expect(writeStoredCart(validItems, storage)).toBe(true);
    expect(storage.getItem(CART_STORAGE_KEY)).toBe(JSON.stringify(validItems));
    expect(readStoredCart(storage)).toEqual(validItems);
  });

  it('rejects corrupt JSON and invalid payloads', () => {
    const cases = [
      '{not-json',
      'null',
      '{}',
      JSON.stringify([{ product, quantity: 0 }]),
      JSON.stringify([{ product, quantity: CART_MAX_QUANTITY + 1 }]),
      JSON.stringify([{ product, quantity: 1.5 }]),
      JSON.stringify([{ product: { ...productFixture, price: -1 }, quantity: 1 }]),
    ];

    for (const raw of cases) {
      expect(readStoredCart(createMemoryStorage({ [CART_STORAGE_KEY]: raw }))).toEqual([]);
    }
  });

  it('tolerates unavailable storage without throwing', () => {
    const storage = createThrowingStorage();

    expect(readStoredCart(storage)).toEqual([]);
    expect(writeStoredCart(validItems, storage)).toBe(false);
  });
});

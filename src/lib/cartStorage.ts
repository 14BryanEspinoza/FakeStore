import * as z from 'zod';
import { CART_MAX_QUANTITY } from './cart';
import { cartItemSchema, type CartItem } from './schemas';
import { readStoredJson, writeStoredJson, type StorageLike } from './storage';

export const CART_STORAGE_KEY = 'fakestore:cart';

const storedCartItemSchema = cartItemSchema.extend({
  quantity: z.number().int().min(1).max(CART_MAX_QUANTITY),
});

const storedCartSchema = z.array(storedCartItemSchema);

export function readStoredCart(storage?: StorageLike | null): CartItem[] {
  const parsed = storedCartSchema.safeParse(readStoredJson(CART_STORAGE_KEY, storage));
  return parsed.success ? parsed.data : [];
}

export function writeStoredCart(items: readonly CartItem[], storage?: StorageLike | null): boolean {
  return writeStoredJson(CART_STORAGE_KEY, items, storage);
}

import { createContext } from 'react';
import type { CartItem, Product } from '../lib/schemas';

export interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  addItem: (product: Product) => void;
}

export const CartContext = createContext<CartContextValue | null>(null);

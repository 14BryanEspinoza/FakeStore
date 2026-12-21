import {
  addProductToCart,
  CART_MAX_QUANTITY,
  getCartItemCount,
  removeProductFromCart,
  setCartItemQuantity,
} from '../lib/cart';
import { formatPrice } from '../lib/formatters';
import type { CartItem, Product } from '../lib/schemas';

export interface CartState {
  items: CartItem[];
  announcement: string;
}

export type CartAction =
  | { type: 'add'; product: Product }
  | { type: 'increment'; productId: number }
  | { type: 'decrement'; productId: number }
  | { type: 'remove'; productId: number }
  | { type: 'clear' }
  | { type: 'checkout'; total: number }
  | { type: 'hydrate'; items: CartItem[] };

export const initialCartState: CartState = { items: [], announcement: '' };

function productLabel(count: number): string {
  return count === 1 ? 'producto' : 'productos';
}

export function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'add': {
      const items = addProductToCart(state.items, action.product);
      const totalCount = getCartItemCount(items);
      return {
        items,
        announcement: `${action.product.title} agregado al carrito. Tienes ${totalCount} ${productLabel(totalCount)} en el carrito.`,
      };
    }

    case 'increment':
    case 'decrement': {
      const existing = state.items.find((item) => item.product.id === action.productId);
      if (!existing) return state;

      if (action.type === 'increment' && existing.quantity >= CART_MAX_QUANTITY) {
        return {
          items: state.items,
          announcement: `Puedes agregar hasta ${CART_MAX_QUANTITY} unidades de ${existing.product.title}.`,
        };
      }

      if (action.type === 'decrement' && existing.quantity <= 1) return state;

      const nextQuantity =
        action.type === 'increment' ? existing.quantity + 1 : existing.quantity - 1;
      const items = setCartItemQuantity(state.items, action.productId, nextQuantity);
      return {
        items,
        announcement: `${existing.product.title}: cantidad actualizada a ${nextQuantity}.`,
      };
    }

    case 'remove': {
      const existing = state.items.find((item) => item.product.id === action.productId);
      if (!existing) return state;

      return {
        items: removeProductFromCart(state.items, action.productId),
        announcement: `${existing.product.title} eliminado del carrito.`,
      };
    }

    case 'clear': {
      if (state.items.length === 0) return state;
      return { items: [], announcement: 'Carrito vaciado.' };
    }

    case 'checkout': {
      return {
        items: [],
        announcement: `Compra simulada confirmada por ${formatPrice(action.total)}. Gracias por tu preferencia.`,
      };
    }

    case 'hydrate': {
      return { items: action.items, announcement: state.announcement };
    }
  }
}

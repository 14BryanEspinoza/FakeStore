import { useCallback, useMemo, useReducer, type ReactNode } from 'react';
import { addProductToCart, getCartItemCount } from '../lib/cart';
import type { CartItem, Product } from '../lib/schemas';
import { CartContext } from './cart';

interface CartState {
  items: CartItem[];
  lastAdded: { title: string; totalCount: number } | null;
}

type CartAction = { type: 'add'; product: Product };

function cartReducer(state: CartState, action: CartAction): CartState {
  if (action.type !== 'add') return state;

  const items = addProductToCart(state.items, action.product);
  return {
    items,
    lastAdded: { title: action.product.title, totalCount: getCartItemCount(items) },
  };
}

interface CartProviderProps {
  children: ReactNode;
}

export function CartProvider({ children }: CartProviderProps) {
  const [state, dispatch] = useReducer(cartReducer, { items: [], lastAdded: null });

  const addItem = useCallback((product: Product) => {
    dispatch({ type: 'add', product });
  }, []);

  const itemCount = getCartItemCount(state.items);

  const value = useMemo(
    () => ({ items: state.items, itemCount, addItem }),
    [state.items, itemCount, addItem]
  );

  const announcement = state.lastAdded
    ? `${state.lastAdded.title} agregado al carrito. Tienes ${state.lastAdded.totalCount} ${
        state.lastAdded.totalCount === 1 ? 'producto' : 'productos'
      } en el carrito.`
    : '';

  return (
    <CartContext.Provider value={value}>
      {children}
      <p className='sr-only' role='status' aria-live='polite' aria-atomic='true'>
        {announcement}
      </p>
    </CartContext.Provider>
  );
}

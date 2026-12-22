import { useCallback, useEffect, useMemo, useReducer, useState, type ReactNode } from 'react';
import { getCartItemCount, getCartTotal } from '../lib/cart';
import { CART_STORAGE_KEY, readStoredCart, writeStoredCart } from '../lib/cartStorage';
import type { Product } from '../lib/schemas';
import { CartContext } from './cart';
import { cartReducer, type CartState } from './cartReducer';

function createInitialCartState(): CartState {
  return { items: readStoredCart(), announcement: '' };
}

interface CartProviderProps {
  children: ReactNode;
}

export function CartProvider({ children }: CartProviderProps) {
  const [state, dispatch] = useReducer(cartReducer, undefined, createInitialCartState);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    writeStoredCart(state.items);
  }, [state.items]);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === CART_STORAGE_KEY) {
        dispatch({ type: 'hydrate', items: readStoredCart() });
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const addItem = useCallback((product: Product) => {
    dispatch({ type: 'add', product });
  }, []);

  const incrementItem = useCallback((productId: number) => {
    dispatch({ type: 'increment', productId });
  }, []);

  const decrementItem = useCallback((productId: number) => {
    dispatch({ type: 'decrement', productId });
  }, []);

  const removeItem = useCallback((productId: number) => {
    dispatch({ type: 'remove', productId });
  }, []);

  const clearCart = useCallback(() => {
    dispatch({ type: 'clear' });
  }, []);

  const checkout = useCallback((total: number) => {
    dispatch({ type: 'checkout', total });
  }, []);

  const buyNow = useCallback((product: Product) => {
    dispatch({ type: 'add', product });
    setIsOpen(true);
  }, []);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const itemCount = getCartItemCount(state.items);
  const total = getCartTotal(state.items);

  const value = useMemo(
    () => ({
      items: state.items,
      itemCount,
      total,
      isOpen,
      addItem,
      incrementItem,
      decrementItem,
      removeItem,
      clearCart,
      checkout,
      buyNow,
      openCart,
      closeCart,
    }),
    [
      state.items,
      itemCount,
      total,
      isOpen,
      addItem,
      incrementItem,
      decrementItem,
      removeItem,
      clearCart,
      checkout,
      buyNow,
      openCart,
      closeCart,
    ]
  );

  return (
    <CartContext.Provider value={value}>
      {children}
      <p className='sr-only' role='status' aria-live='polite' aria-atomic='true'>
        {state.announcement}
      </p>
    </CartContext.Provider>
  );
}

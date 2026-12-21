import { useCallback } from 'react';
import type { Product } from '../lib/schemas';
import { fetchProducts } from '../services/api';
import { useAsyncData, type AsyncResult } from './useAsyncData';

export function useProducts(): AsyncResult<Product[]> {
  const load = useCallback((signal: AbortSignal) => fetchProducts({ signal }), []);
  return useAsyncData('products', load);
}

import { useCallback } from 'react';
import type { Product } from '../lib/schemas';
import { fetchProduct } from '../services/api';
import { useAsyncData, type AsyncResult } from './useAsyncData';

export function useProduct(id: number | null): AsyncResult<Product> {
  const key = id === null ? 'product:invalid' : `product:${id}`;
  const load = useCallback(
    (signal: AbortSignal) => fetchProduct(id ?? Number.NaN, { signal }),
    [id]
  );

  return useAsyncData(key, load);
}

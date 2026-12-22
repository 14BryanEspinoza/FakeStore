import { useCallback } from 'react';
import type { Category } from '../lib/schemas';
import { fetchCategories } from '../services/api';
import { useAsyncData, type AsyncResult } from './useAsyncData';

export function useCategories(): AsyncResult<Category[]> {
  const load = useCallback((signal: AbortSignal) => fetchCategories({ signal }), []);
  return useAsyncData('categories', load);
}

import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { clearCatalogFilters, getCatalogFilters, setCatalogFilter } from '../lib/catalog';

export function useCatalogFilters() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { query, category } = getCatalogFilters(searchParams);

  const setQuery = useCallback(
    (value: string) => {
      setSearchParams((current) => setCatalogFilter(current, 'q', value), { replace: true });
    },
    [setSearchParams]
  );

  const setCategory = useCallback(
    (value: string | null) => {
      setSearchParams((current) => setCatalogFilter(current, 'category', value), {
        replace: true,
      });
    },
    [setSearchParams]
  );

  const clearFilters = useCallback(() => {
    setSearchParams((current) => clearCatalogFilters(current), { replace: true });
  }, [setSearchParams]);

  return { query, category, setQuery, setCategory, clearFilters };
}

export interface CatalogFilters {
  query: string;
  category: string | null;
}

export function getCatalogFilters(searchParams: URLSearchParams): CatalogFilters {
  const query = searchParams.get('q') ?? '';
  const category = searchParams.get('category')?.trim() ?? '';

  return { query, category: category === '' ? null : category };
}

export function setCatalogFilter(
  searchParams: URLSearchParams,
  key: 'q' | 'category',
  value: string | null
): URLSearchParams {
  const next = new URLSearchParams(searchParams);
  const raw = value ?? '';
  const normalized = key === 'category' ? raw.trim() : raw;

  if (normalized.trim() === '') {
    next.delete(key);
  } else {
    next.set(key, normalized);
  }

  return next;
}

export function clearCatalogFilters(searchParams: URLSearchParams): URLSearchParams {
  const next = new URLSearchParams(searchParams);
  next.delete('q');
  next.delete('category');
  return next;
}

export function hasCatalogFilters(filters: CatalogFilters): boolean {
  return filters.query.trim() !== '' || filters.category !== null;
}

export function parseProductId(value: string | null | undefined): number | null {
  if (!value || !/^[1-9]\d*$/.test(value)) return null;

  const id = Number(value);
  return Number.isSafeInteger(id) ? id : null;
}

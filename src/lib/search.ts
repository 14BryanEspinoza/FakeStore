import { formatCategory } from './formatters';
import type { Category, Product } from './schemas';

export interface ProductFilters {
  query?: string;
  category?: Category | null;
}

export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

export function searchProducts(products: readonly Product[], query: string): Product[] {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) return [...products];

  return products.filter((product) => {
    const haystack = normalizeText(
      `${product.title} ${product.category} ${formatCategory(product.category)}`
    );
    return haystack.includes(normalizedQuery);
  });
}

export function filterByCategory(
  products: readonly Product[],
  category: Category | null | undefined
): Product[] {
  if (category === null || category === undefined || category.trim() === '') {
    return [...products];
  }

  const normalizedCategory = normalizeText(category);
  return products.filter((product) => normalizeText(product.category) === normalizedCategory);
}

export function filterProducts(
  products: readonly Product[],
  filters: ProductFilters = {}
): Product[] {
  return searchProducts(filterByCategory(products, filters.category), filters.query ?? '');
}

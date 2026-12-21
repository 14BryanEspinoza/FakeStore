import type { Category } from './schemas';

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

const ratingFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const categoryLabels: Record<string, string> = {
  electronics: 'Electrónica',
  jewelery: 'Joyería',
  "men's clothing": 'Ropa de hombre',
  "women's clothing": 'Ropa de mujer',
};

export function formatPrice(value: number): string {
  return currencyFormatter.format(Number.isFinite(value) ? value : 0);
}

export function formatRating(rate: number): string {
  const clamped = Number.isFinite(rate) ? Math.min(5, Math.max(0, rate)) : 0;
  return ratingFormatter.format(clamped);
}

export function formatCategory(category: Category): string {
  const trimmed = category.trim();
  if (trimmed === '') return '';

  const label = categoryLabels[trimmed.toLowerCase()];
  if (label) return label;

  return `${trimmed.charAt(0).toUpperCase()}${trimmed.slice(1)}`;
}

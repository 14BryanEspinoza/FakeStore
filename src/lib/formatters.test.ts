import { describe, expect, it } from 'vitest';
import { formatCategory, formatPrice, formatRating } from './formatters';

describe('formatters', () => {
  it('formats USD prices', () => {
    expect(formatPrice(109.95)).toBe('$109.95');
    expect(formatPrice(0)).toBe('$0.00');
    expect(formatPrice(1234.5)).toBe('$1,234.50');
    expect(formatPrice(Number.NaN)).toBe('$0.00');
  });

  it('formats ratings clamped to the 0-5 range with one decimal', () => {
    expect(formatRating(4.123)).toBe('4.1');
    expect(formatRating(5)).toBe('5.0');
    expect(formatRating(-1)).toBe('0.0');
    expect(formatRating(9)).toBe('5.0');
    expect(formatRating(Number.NaN)).toBe('0.0');
  });

  it('translates known categories and preserves unknown ones', () => {
    expect(formatCategory('electronics')).toBe('Electrónica');
    expect(formatCategory('jewelery')).toBe('Joyería');
    expect(formatCategory("men's clothing")).toBe('Ropa de hombre');
    expect(formatCategory("women's clothing")).toBe('Ropa de mujer');
    expect(formatCategory('home decor')).toBe('Home decor');
    expect(formatCategory('  electronics  ')).toBe('Electrónica');
    expect(formatCategory('')).toBe('');
  });
});

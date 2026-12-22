import { describe, expect, it } from 'vitest';
import {
  clearCatalogFilters,
  getCatalogFilters,
  hasCatalogFilters,
  parseProductId,
  setCatalogFilter,
} from './catalog';

describe('catalog URL helpers', () => {
  it('reads q and category from search params', () => {
    const params = new URLSearchParams('?q=backpack&category=electronics');

    expect(getCatalogFilters(params)).toEqual({
      query: 'backpack',
      category: 'electronics',
    });
  });

  it('returns empty defaults and preserves query spaces while trimming category', () => {
    expect(getCatalogFilters(new URLSearchParams())).toEqual({ query: '', category: null });
    expect(
      getCatalogFilters(new URLSearchParams('q=men%27s%20&category=%20electronics%20'))
    ).toEqual({
      query: "men's ",
      category: 'electronics',
    });
  });

  it('updates only the requested filter and keeps the other one', () => {
    const current = new URLSearchParams('q=backpack&category=electronics');

    const withQuery = setCatalogFilter(current, 'q', 'ssd');
    expect(withQuery.toString()).toBe('q=ssd&category=electronics');
    expect(current.toString()).toBe('q=backpack&category=electronics');

    const withoutCategory = setCatalogFilter(current, 'category', '   ');
    expect(withoutCategory.toString()).toBe('q=backpack');

    const preservedSpaces = setCatalogFilter(current, 'q', 'men ');
    expect(preservedSpaces.get('q')).toBe('men ');
  });

  it('clears q and category but keeps unrelated params', () => {
    const params = new URLSearchParams('q=ssd&category=electronics&sort=price');

    const cleared = clearCatalogFilters(params);
    expect(cleared.toString()).toBe('sort=price');
    expect(params.get('q')).toBe('ssd');
  });

  it('detects active filters', () => {
    expect(hasCatalogFilters({ query: '', category: null })).toBe(false);
    expect(hasCatalogFilters({ query: '   ', category: null })).toBe(false);
    expect(hasCatalogFilters({ query: 'ssd', category: null })).toBe(true);
    expect(hasCatalogFilters({ query: '', category: 'electronics' })).toBe(true);
  });
});

describe('parseProductId', () => {
  it('accepts positive integer ids only', () => {
    expect(parseProductId('1')).toBe(1);
    expect(parseProductId('20')).toBe(20);
    expect(parseProductId('0')).toBeNull();
    expect(parseProductId('-1')).toBeNull();
    expect(parseProductId('1.5')).toBeNull();
    expect(parseProductId('abc')).toBeNull();
    expect(parseProductId('01')).toBeNull();
    expect(parseProductId(undefined)).toBeNull();
    expect(parseProductId('999999999999999999999')).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import productsFixture from './__fixtures__/products.json';
import { productsSchema } from './schemas';
import { filterByCategory, filterProducts, normalizeText, searchProducts } from './search';

const products = productsSchema.parse(productsFixture);

describe('search helpers', () => {
  it('normalizes case, accents and whitespace', () => {
    expect(normalizeText('  Electrónica   PORTÁTIL ')).toBe('electronica portatil');
    expect(normalizeText('Joyería')).toBe('joyeria');
  });

  it('returns a copy when the query is empty', () => {
    const result = searchProducts(products, '   ');

    expect(result).toHaveLength(products.length);
    expect(result).not.toBe(products);
  });

  it('searches by title, category slug and Spanish category label without accents', () => {
    const electronics = searchProducts(products, 'electronica');
    expect(electronics).toHaveLength(6);
    expect(electronics.every((product) => product.category === 'electronics')).toBe(true);

    const jewelry = searchProducts(products, 'joyeria');
    expect(jewelry).toHaveLength(4);
    expect(jewelry.every((product) => product.category === 'jewelery')).toBe(true);

    const electronicsWithAccent = searchProducts(products, 'electrónica');
    expect(electronicsWithAccent).toHaveLength(6);

    const backpack = searchProducts(products, 'backpack');
    expect(backpack.map((product) => product.id)).toEqual([1]);
  });

  it('filters by category and treats empty or missing categories as all products', () => {
    const electronics = filterByCategory(products, 'electronics');
    expect(electronics).toHaveLength(6);
    expect(electronics.every((product) => product.category === 'electronics')).toBe(true);

    const withAccent = filterByCategory(products, 'electronics'.toUpperCase());
    expect(withAccent).toHaveLength(6);

    const all = filterByCategory(products, null);
    expect(all).toHaveLength(products.length);
    expect(all).not.toBe(products);

    const allFromEmpty = filterByCategory(products, '');
    expect(allFromEmpty).toHaveLength(products.length);
  });

  it('combines search and category filters', () => {
    const results = filterProducts(products, { query: 'ssd', category: 'electronics' });

    expect(results.map((product) => product.id)).toEqual([10, 11]);
    expect(filterProducts(products, {})).toHaveLength(products.length);
  });
});

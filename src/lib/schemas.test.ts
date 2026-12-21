import { describe, expect, it } from 'vitest';
import categoriesFixture from './__fixtures__/categories.json';
import productFixture from './__fixtures__/product.json';
import productsFixture from './__fixtures__/products.json';
import { cartItemSchema, categoriesSchema, productSchema, productsSchema } from './schemas';

describe('schemas', () => {
  it('validates the real FakeStore products fixture', () => {
    const result = productsSchema.safeParse(productsFixture);

    expect(result.success).toBe(true);
    if (!result.success) return;

    expect(result.data).toHaveLength(20);
    expect(result.data[0]).toMatchObject({
      id: 1,
      title: 'Fjallraven - Foldsack No. 1 Backpack, Fits 15 Laptops',
      price: 109.95,
      category: "men's clothing",
    });
    expect(result.data[0]?.rating.rate).toBeGreaterThanOrEqual(0);
    expect(result.data[0]?.rating.rate).toBeLessThanOrEqual(5);
  });

  it('validates the real FakeStore categories fixture', () => {
    const result = categoriesSchema.safeParse(categoriesFixture);

    expect(result.success).toBe(true);
    if (!result.success) return;

    expect(result.data).toEqual(['electronics', 'jewelery', "men's clothing", "women's clothing"]);
  });

  it('validates a single product fixture', () => {
    const result = productSchema.safeParse(productFixture);

    expect(result.success).toBe(true);
    if (!result.success) return;

    expect(result.data.id).toBe(1);
    expect(result.data.image).toMatch(/^https:\/\//);
  });

  it('rejects invalid product payloads', () => {
    expect(productSchema.safeParse({ ...productFixture, id: '1' }).success).toBe(false);
    expect(productSchema.safeParse({ ...productFixture, price: -1 }).success).toBe(false);
    expect(productSchema.safeParse({ ...productFixture, image: 'not-a-url' }).success).toBe(false);
    expect(
      productSchema.safeParse({ ...productFixture, rating: { rate: 6, count: 1 } }).success
    ).toBe(false);
    expect(
      productSchema.safeParse({ ...productFixture, rating: { rate: 4, count: -1 } }).success
    ).toBe(false);
  });

  it('validates cart items with positive integer quantities', () => {
    expect(cartItemSchema.safeParse({ product: productFixture, quantity: 2 }).success).toBe(true);
    expect(cartItemSchema.safeParse({ product: productFixture, quantity: 0 }).success).toBe(false);
    expect(cartItemSchema.safeParse({ product: productFixture, quantity: 1.5 }).success).toBe(
      false
    );
  });
});

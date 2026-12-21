import { vi } from 'vitest';
import categoriesFixture from '../lib/__fixtures__/categories.json';
import productFixture from '../lib/__fixtures__/product.json';
import productsFixture from '../lib/__fixtures__/products.json';

export interface MockApiState {
  productsErrorStatus: number | null;
  categoriesErrorStatus: number | null;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function textResponse(body: string, status = 200): Response {
  return new Response(body, {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function readUrl(input: RequestInfo | URL): string {
  if (typeof input === 'string') return input;
  if (input instanceof URL) return input.toString();
  return input.url;
}

export function createMockApi(initial: Partial<MockApiState> = {}) {
  const state: MockApiState = {
    productsErrorStatus: null,
    categoriesErrorStatus: null,
    ...initial,
  };

  const fetchMock = vi.fn<typeof fetch>(async (input) => {
    const { pathname } = new URL(readUrl(input));

    if (pathname === '/products') {
      if (state.productsErrorStatus !== null) {
        return jsonResponse({ message: 'unavailable' }, state.productsErrorStatus);
      }
      return jsonResponse(productsFixture);
    }

    if (pathname === '/products/categories') {
      if (state.categoriesErrorStatus !== null) {
        return jsonResponse({ message: 'unavailable' }, state.categoriesErrorStatus);
      }
      return jsonResponse(categoriesFixture);
    }

    const productMatch = /^\/products\/(\d+)$/.exec(pathname);
    if (productMatch) {
      const id = Number(productMatch[1]);
      if (id === 1) return jsonResponse(productFixture);
      if (id === 999) return textResponse('');
      return jsonResponse({ message: 'not found' }, 404);
    }

    if (pathname.startsWith('/products/category/')) {
      return jsonResponse(productsFixture);
    }

    return jsonResponse({ message: 'not found' }, 404);
  });

  return { fetchMock, state };
}

export function countRequests(fetchMock: ReturnType<typeof createMockApi>['fetchMock']): {
  products: number;
  categories: number;
} {
  const calls = fetchMock.mock.calls.map(([input]) => new URL(readUrl(input)).pathname);
  return {
    products: calls.filter((path) => path === '/products').length,
    categories: calls.filter((path) => path === '/products/categories').length,
  };
}

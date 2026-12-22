import { describe, expect, it, vi } from 'vitest';
import categoriesFixture from '../lib/__fixtures__/categories.json';
import productFixture from '../lib/__fixtures__/product.json';
import productsFixture from '../lib/__fixtures__/products.json';
import { createApiClient, normalizeApiBaseUrl } from './api';
import { ApiError } from './errors';

const BASE_URL = 'https://api.test';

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

function createFetchMock(implementation: (url: string, init?: RequestInit) => Promise<Response>) {
  return vi.fn<typeof fetch>(async (input, init) => {
    const url =
      typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    return implementation(url, init);
  });
}

describe('API client', () => {
  it('fetches and validates products, categories, product detail and category products', async () => {
    const fetchMock = createFetchMock(async (url) => {
      if (url === `${BASE_URL}/products`) return jsonResponse(productsFixture);
      if (url === `${BASE_URL}/products/categories`) return jsonResponse(categoriesFixture);
      if (url === `${BASE_URL}/products/1`) return jsonResponse(productFixture);
      if (url === `${BASE_URL}/products/category/men's%20clothing`) {
        return jsonResponse([productFixture]);
      }
      return jsonResponse({ message: 'not found' }, 404);
    });
    const client = createApiClient({
      baseUrl: `${BASE_URL}/`,
      fetchImpl: fetchMock,
      retries: 0,
    });

    await expect(client.getProducts()).resolves.toHaveLength(20);
    await expect(client.getCategories()).resolves.toEqual(categoriesFixture);
    await expect(client.getProduct(1)).resolves.toMatchObject({ id: 1 });
    await expect(client.getProductsByCategory("men's clothing")).resolves.toHaveLength(1);

    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(`${BASE_URL}/products`);
    expect(fetchMock.mock.calls[2]?.[0]).toBe(`${BASE_URL}/products/1`);
    expect(fetchMock.mock.calls[3]?.[0]).toBe(`${BASE_URL}/products/category/men's%20clothing`);
  });

  it('deduplicates concurrent requests and caches successful responses', async () => {
    let resolveFirst: ((response: Response) => void) | undefined;
    let callCount = 0;
    const fetchMock = createFetchMock(() => {
      callCount += 1;
      if (callCount === 1) {
        return new Promise<Response>((resolve) => {
          resolveFirst = resolve;
        });
      }
      return Promise.resolve(jsonResponse(productsFixture));
    });
    const client = createApiClient({ baseUrl: BASE_URL, fetchImpl: fetchMock, retries: 0 });

    const first = client.getProducts();
    const second = client.getProducts();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    resolveFirst?.(jsonResponse(productsFixture));
    const [firstResult, secondResult] = await Promise.all([first, second]);

    expect(firstResult).toHaveLength(20);
    expect(secondResult).toBe(firstResult);
    await expect(client.getProducts()).resolves.toBe(firstResult);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    client.clearCache();
    await expect(client.getProducts()).resolves.toHaveLength(20);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('rejects invalid and malformed responses with a typed error', async () => {
    const invalidClient = createApiClient({
      baseUrl: BASE_URL,
      retries: 0,
      fetchImpl: createFetchMock(async () => jsonResponse({ unexpected: true })),
    });
    await expect(invalidClient.getProducts()).rejects.toMatchObject({
      kind: 'invalid-response',
      message: 'La respuesta de la tienda no es válida.',
    });

    const malformedClient = createApiClient({
      baseUrl: BASE_URL,
      retries: 0,
      fetchImpl: createFetchMock(async () => textResponse('{not json')),
    });
    await expect(malformedClient.getCategories()).rejects.toMatchObject({
      kind: 'invalid-response',
    });

    const emptyClient = createApiClient({
      baseUrl: BASE_URL,
      retries: 0,
      fetchImpl: createFetchMock(async () => textResponse('')),
    });
    await expect(emptyClient.getCategories()).rejects.toMatchObject({
      kind: 'invalid-response',
    });
  });

  it('maps empty product bodies, invalid ids and 404 responses to not-found', async () => {
    const fetchMock = createFetchMock(async (url) => {
      if (url.endsWith('/products/999')) return textResponse('');
      return jsonResponse({ message: 'not found' }, 404);
    });
    const client = createApiClient({
      baseUrl: BASE_URL,
      fetchImpl: fetchMock,
      retries: 1,
      retryDelayMs: 0,
    });

    const emptyError: unknown = await client.getProduct(999).catch((error: unknown) => error);
    expect(emptyError).toBeInstanceOf(ApiError);
    expect(emptyError).toMatchObject({ kind: 'not-found' });
    await expect(client.getProduct(404)).rejects.toMatchObject({ kind: 'not-found' });
    expect(fetchMock).toHaveBeenCalledTimes(2);

    await expect(client.getProduct(0)).rejects.toMatchObject({ kind: 'not-found' });
    await expect(client.getProduct(1.5)).rejects.toMatchObject({ kind: 'not-found' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('maps HTTP errors and retries retriable failures', async () => {
    const serverErrorMock = createFetchMock(async () => jsonResponse({ message: 'error' }, 503));
    const failingClient = createApiClient({
      baseUrl: BASE_URL,
      fetchImpl: serverErrorMock,
      retries: 1,
      retryDelayMs: 0,
    });

    await expect(failingClient.getCategories()).rejects.toMatchObject({
      kind: 'http',
      status: 503,
    });
    expect(serverErrorMock).toHaveBeenCalledTimes(2);

    let calls = 0;
    const networkMock = createFetchMock(async () => {
      calls += 1;
      if (calls === 1) throw new TypeError('Failed to fetch');
      return jsonResponse(categoriesFixture);
    });
    const retryingClient = createApiClient({
      baseUrl: BASE_URL,
      fetchImpl: networkMock,
      retries: 1,
      retryDelayMs: 0,
    });

    await expect(retryingClient.getCategories()).resolves.toEqual(categoriesFixture);
    expect(networkMock).toHaveBeenCalledTimes(2);
  });

  it('does not cache failed requests', async () => {
    let calls = 0;
    const fetchMock = createFetchMock(async () => {
      calls += 1;
      if (calls === 1) return jsonResponse({ message: 'error' }, 500);
      return jsonResponse(productsFixture);
    });
    const client = createApiClient({
      baseUrl: BASE_URL,
      fetchImpl: fetchMock,
      retries: 0,
    });

    await expect(client.getProducts()).rejects.toMatchObject({ kind: 'http', status: 500 });
    await expect(client.getProducts()).resolves.toHaveLength(20);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('retries retriable rate-limit responses and succeeds', async () => {
    let calls = 0;
    const fetchMock = createFetchMock(async () => {
      calls += 1;
      if (calls === 1) return jsonResponse({ message: 'too many requests' }, 429);
      return jsonResponse(categoriesFixture);
    });
    const client = createApiClient({
      baseUrl: BASE_URL,
      fetchImpl: fetchMock,
      retries: 1,
      retryDelayMs: 0,
    });

    await expect(client.getCategories()).resolves.toEqual(categoriesFixture);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('aborts while waiting to retry a failed request', async () => {
    const fetchMock = createFetchMock(async () => jsonResponse({ message: 'unavailable' }, 503));
    const client = createApiClient({
      baseUrl: BASE_URL,
      fetchImpl: fetchMock,
      retries: 2,
      retryDelayMs: 1000,
    });
    const controller = new AbortController();

    const request = client.getProducts({ signal: controller.signal });
    const rejection = expect(request).rejects.toMatchObject({ kind: 'aborted' });
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    controller.abort();

    await rejection;
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('aborts timed-out requests as a network error', async () => {
    let fetchSignal: AbortSignal | undefined;
    const fetchMock = createFetchMock((_url, init) => {
      fetchSignal = init?.signal ?? undefined;
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('Aborted', 'AbortError'));
        });
      });
    });
    const client = createApiClient({
      baseUrl: BASE_URL,
      fetchImpl: fetchMock,
      timeoutMs: 10,
      retries: 0,
    });

    await expect(client.getProducts()).rejects.toMatchObject({
      kind: 'network',
      message: expect.stringContaining('tardó demasiado'),
    });
    expect(fetchSignal?.aborted).toBe(true);
  });

  it('cancels a caller request with an aborted error', async () => {
    let fetchSignal: AbortSignal | undefined;
    const fetchMock = createFetchMock((_url, init) => {
      fetchSignal = init?.signal ?? undefined;
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('Aborted', 'AbortError'));
        });
      });
    });
    const client = createApiClient({
      baseUrl: BASE_URL,
      fetchImpl: fetchMock,
      timeoutMs: 60_000,
      retries: 0,
    });
    const controller = new AbortController();

    const request = client.getProducts({ signal: controller.signal });
    controller.abort();

    await expect(request).rejects.toMatchObject({ kind: 'aborted' });
    expect(fetchSignal?.aborted).toBe(true);
  });
});

describe('API base URL normalization', () => {
  it('uses VITE_API_BASE_URL when present and falls back when blank', () => {
    expect(normalizeApiBaseUrl(undefined)).toBeUndefined();
    expect(normalizeApiBaseUrl('   ')).toBeUndefined();
    expect(normalizeApiBaseUrl(' /api ')).toBe('/api');
    expect(normalizeApiBaseUrl('https://api.example.com')).toBe('https://api.example.com');
  });
});

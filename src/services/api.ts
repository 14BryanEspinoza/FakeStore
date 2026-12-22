import type { ZodType } from 'zod';
import {
  categoriesSchema,
  productSchema,
  productsSchema,
  type Category,
  type Product,
} from '../lib/schemas';
import { ApiError } from './errors';

export const DEFAULT_API_BASE_URL = 'https://fakestoreapi.com';
const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_RETRIES = 1;
const DEFAULT_RETRY_DELAY_MS = 250;
const RETRIABLE_HTTP_STATUSES = new Set([408, 425, 429]);

export interface ApiRequestOptions {
  signal?: AbortSignal;
}

export interface ApiClientConfig {
  baseUrl?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  retries?: number;
  retryDelayMs?: number;
}

export interface ApiClient {
  getProducts(options?: ApiRequestOptions): Promise<Product[]>;
  getProduct(id: number, options?: ApiRequestOptions): Promise<Product>;
  getCategories(options?: ApiRequestOptions): Promise<Category[]>;
  getProductsByCategory(category: Category, options?: ApiRequestOptions): Promise<Product[]>;
  clearCache(): void;
}

interface InFlightEntry {
  controller: AbortController;
  promise: Promise<unknown>;
  subscribers: number;
}

interface RequestBehavior {
  emptyAsNotFound?: boolean;
}

function isRetriable(error: ApiError): boolean {
  if (error.kind === 'network') return true;
  if (error.kind !== 'http' || error.status === undefined) return false;
  return RETRIABLE_HTTP_STATUSES.has(error.status) || error.status >= 500;
}

function wait(ms: number, signal: AbortSignal): Promise<void> {
  if (ms <= 0) return Promise.resolve();

  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(ApiError.aborted(signal.reason));
      return;
    }

    const timer = setTimeout(() => {
      cleanup();
      resolve();
    }, ms);

    function cleanup(): void {
      clearTimeout(timer);
      signal.removeEventListener('abort', handleAbort);
    }

    function handleAbort(): void {
      cleanup();
      reject(ApiError.aborted(signal.reason));
    }

    signal.addEventListener('abort', handleAbort, { once: true });
  });
}

async function requestOnce<T>(
  url: string,
  schema: ZodType<T>,
  callerSignal: AbortSignal,
  timeoutMs: number,
  fetchImpl: typeof fetch,
  emptyAsNotFound: boolean
): Promise<T> {
  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => timeoutController.abort(), timeoutMs);
  const signal = AbortSignal.any([callerSignal, timeoutController.signal]);

  try {
    const response = await fetchImpl(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });

    if (response.status === 404) throw ApiError.notFound();
    if (!response.ok) throw ApiError.http(response.status);

    const body = await response.text();

    if (body.trim() === '') {
      if (emptyAsNotFound) throw ApiError.notFound();
      throw ApiError.invalidResponse(new Error('Empty response body'));
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(body);
    } catch (error) {
      throw ApiError.invalidResponse(error);
    }

    const result = schema.safeParse(parsed);
    if (!result.success) throw ApiError.invalidResponse(result.error);

    return result.data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (callerSignal.aborted) throw ApiError.aborted(error);
    if (timeoutController.signal.aborted) throw ApiError.network(error, { timedOut: true });
    throw ApiError.network(error);
  } finally {
    clearTimeout(timeoutId);
  }
}

function subscribe<T>(
  entry: InFlightEntry,
  key: string,
  inFlight: Map<string, InFlightEntry>,
  signal?: AbortSignal
): Promise<T> {
  if (signal?.aborted) return Promise.reject(ApiError.aborted(signal.reason));

  return new Promise<T>((resolve, reject) => {
    let settled = false;

    function release(): boolean {
      if (settled) return false;
      settled = true;
      entry.subscribers = Math.max(0, entry.subscribers - 1);
      signal?.removeEventListener('abort', handleAbort);
      return true;
    }

    function handleAbort(): void {
      if (!release()) return;

      if (entry.subscribers === 0 && inFlight.get(key) === entry) {
        inFlight.delete(key);
        entry.controller.abort(signal?.reason);
      }

      reject(ApiError.aborted(signal?.reason));
    }

    entry.subscribers += 1;
    signal?.addEventListener('abort', handleAbort, { once: true });

    entry.promise.then(
      (value) => {
        if (!release()) return;
        resolve(value as T);
      },
      (error: unknown) => {
        if (!release()) return;
        reject(error);
      }
    );
  });
}

export function createApiClient(config: ApiClientConfig = {}): ApiClient {
  const baseUrl = (config.baseUrl ?? DEFAULT_API_BASE_URL).replace(/\/+$/, '');
  const fetchImpl: typeof fetch =
    config.fetchImpl ?? ((input, init) => globalThis.fetch(input, init));
  const timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const retries = Math.max(0, Math.trunc(config.retries ?? DEFAULT_RETRIES));
  const retryDelayMs = Math.max(0, config.retryDelayMs ?? DEFAULT_RETRY_DELAY_MS);

  const cache = new Map<string, unknown>();
  const inFlight = new Map<string, InFlightEntry>();

  async function execute<T>(
    path: string,
    schema: ZodType<T>,
    signal: AbortSignal,
    behavior: RequestBehavior = {}
  ): Promise<T> {
    const url = `${baseUrl}${path}`;
    const maxAttempts = retries + 1;
    let lastError: ApiError = ApiError.network();

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        return await requestOnce(
          url,
          schema,
          signal,
          timeoutMs,
          fetchImpl,
          behavior.emptyAsNotFound ?? false
        );
      } catch (error) {
        const apiError = error instanceof ApiError ? error : ApiError.network(error);
        lastError = apiError;

        if (!isRetriable(apiError) || attempt === maxAttempts) throw apiError;

        await wait(retryDelayMs * attempt, signal);
      }
    }

    throw lastError;
  }

  function request<T>(
    path: string,
    schema: ZodType<T>,
    options: ApiRequestOptions = {},
    behavior: RequestBehavior = {}
  ): Promise<T> {
    if (cache.has(path)) {
      return Promise.resolve(cache.get(path) as T);
    }

    let entry = inFlight.get(path);
    if (!entry) {
      const controller = new AbortController();
      const created: InFlightEntry = {
        controller,
        promise: Promise.resolve(),
        subscribers: 0,
      };

      created.promise = execute(path, schema, controller.signal, behavior)
        .then((data) => {
          cache.set(path, data);
          return data;
        })
        .finally(() => {
          if (inFlight.get(path) === created) inFlight.delete(path);
        });

      inFlight.set(path, created);
      entry = created;
    }

    return subscribe<T>(entry, path, inFlight, options.signal);
  }

  return {
    getProducts(options) {
      return request('/products', productsSchema, options);
    },

    getProduct(id, options) {
      if (!Number.isInteger(id) || id <= 0) {
        return Promise.reject(ApiError.notFound());
      }

      const path = `/products/${id}`;
      return request(path, productSchema, options, { emptyAsNotFound: true });
    },

    getCategories(options) {
      return request('/products/categories', categoriesSchema, options);
    },

    getProductsByCategory(category, options) {
      const path = `/products/category/${encodeURIComponent(category)}`;
      return request(path, productsSchema, options);
    },

    clearCache() {
      cache.clear();
    },
  };
}

export function normalizeApiBaseUrl(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export const apiClient = createApiClient({
  baseUrl: normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL),
});

export const fetchProducts = (options?: ApiRequestOptions): Promise<Product[]> =>
  apiClient.getProducts(options);

export const fetchProduct = (id: number, options?: ApiRequestOptions): Promise<Product> =>
  apiClient.getProduct(id, options);

export const fetchCategories = (options?: ApiRequestOptions): Promise<Category[]> =>
  apiClient.getCategories(options);

export const fetchProductsByCategory = (
  category: Category,
  options?: ApiRequestOptions
): Promise<Product[]> => apiClient.getProductsByCategory(category, options);

export const clearApiCache = (): void => apiClient.clearCache();

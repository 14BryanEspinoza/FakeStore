import { describe, expect, it } from 'vitest';
import { ApiError } from './errors';

describe('ApiError', () => {
  it('creates typed errors with Spanish messages', () => {
    const cause = new Error('offline');
    const network = ApiError.network(cause);

    expect(network).toBeInstanceOf(Error);
    expect(network).toBeInstanceOf(ApiError);
    expect(network.name).toBe('ApiError');
    expect(network.kind).toBe('network');
    expect(network.message).toContain('conexión');
    expect(network.cause).toBe(cause);
    expect(network.status).toBeUndefined();

    const timeout = ApiError.network(new Error('slow'), { timedOut: true });
    expect(timeout.kind).toBe('network');
    expect(timeout.message).toContain('tardó demasiado');

    const http = ApiError.http(503);
    expect(http.kind).toBe('http');
    expect(http.status).toBe(503);
    expect(http.message).toContain('HTTP 503');

    const invalid = ApiError.invalidResponse(new Error('bad json'));
    expect(invalid.kind).toBe('invalid-response');
    expect(invalid.message).toBe('La respuesta de la tienda no es válida.');

    const aborted = ApiError.aborted();
    expect(aborted.kind).toBe('aborted');

    const notFound = ApiError.notFound();
    expect(notFound.kind).toBe('not-found');
    expect(notFound.message).toBe('No encontramos el producto solicitado.');
  });
});

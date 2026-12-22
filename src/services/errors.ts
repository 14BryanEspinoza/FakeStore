export type ApiErrorKind = 'network' | 'http' | 'invalid-response' | 'aborted' | 'not-found';

interface ApiErrorDetails {
  status?: number;
  cause?: unknown;
}

const messages = {
  network: 'No se pudo conectar con la tienda. Revisa tu conexión e inténtalo de nuevo.',
  timeout: 'La tienda tardó demasiado en responder. Inténtalo de nuevo.',
  invalidResponse: 'La respuesta de la tienda no es válida.',
  aborted: 'La solicitud fue cancelada.',
  notFound: 'No encontramos el producto solicitado.',
} as const;

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status?: number;

  constructor(kind: ApiErrorKind, message: string, details: ApiErrorDetails = {}) {
    super(message, { cause: details.cause });
    this.name = 'ApiError';
    this.kind = kind;
    this.status = details.status;
  }

  static network(cause?: unknown, options: { timedOut?: boolean } = {}): ApiError {
    return new ApiError('network', options.timedOut ? messages.timeout : messages.network, {
      cause,
    });
  }

  static http(status: number): ApiError {
    return new ApiError(
      'http',
      `La tienda respondió con un error (HTTP ${status}). Inténtalo de nuevo más tarde.`,
      { status }
    );
  }

  static invalidResponse(cause?: unknown): ApiError {
    return new ApiError('invalid-response', messages.invalidResponse, { cause });
  }

  static aborted(cause?: unknown): ApiError {
    return new ApiError('aborted', messages.aborted, { cause });
  }

  static notFound(): ApiError {
    return new ApiError('not-found', messages.notFound);
  }
}

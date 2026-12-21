import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../services/errors';

export type AsyncStatus = 'idle' | 'loading' | 'success' | 'error';

type AsyncSnapshot<T> =
  | { status: 'idle'; data: null; error: null }
  | { status: 'loading'; data: null; error: null }
  | { status: 'success'; data: T; error: null }
  | { status: 'error'; data: null; error: ApiError };

export type AsyncResult<T> = AsyncSnapshot<T> & { retry: () => void };

type Loader<T> = (signal: AbortSignal) => Promise<T>;
type InternalState<T> = AsyncSnapshot<T> & { key: string | null };

function fallbackSnapshot<T>(status: 'idle' | 'loading'): AsyncSnapshot<T> {
  if (status === 'idle') return { status: 'idle', data: null, error: null };
  return { status: 'loading', data: null, error: null };
}

export function useAsyncData<T>(key: string | null, load: Loader<T> | null): AsyncResult<T> {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<InternalState<T>>({
    key: null,
    status: 'idle',
    data: null,
    error: null,
  });

  useEffect(() => {
    if (key === null || load === null) {
      setState({ key, status: 'idle', data: null, error: null });
      return;
    }

    const controller = new AbortController();
    let active = true;

    setState({ key, status: 'loading', data: null, error: null });

    load(controller.signal).then(
      (data) => {
        if (!active) return;
        setState({ key, status: 'success', data, error: null });
      },
      (error: unknown) => {
        if (!active) return;
        if (error instanceof ApiError && error.kind === 'aborted') return;

        const apiError = error instanceof ApiError ? error : ApiError.network(error);
        setState({ key, status: 'error', data: null, error: apiError });
      }
    );

    return () => {
      active = false;
      controller.abort();
    };
  }, [attempt, key, load]);

  const retry = useCallback(() => {
    setAttempt((current) => current + 1);
  }, []);

  let snapshot: AsyncSnapshot<T>;
  if (state.key === key) {
    snapshot = state;
  } else if (key === null || load === null) {
    snapshot = fallbackSnapshot<T>('idle');
  } else {
    snapshot = fallbackSnapshot<T>('loading');
  }

  switch (snapshot.status) {
    case 'idle':
      return { status: 'idle', data: null, error: null, retry };
    case 'loading':
      return { status: 'loading', data: null, error: null, retry };
    case 'success':
      return { status: 'success', data: snapshot.data, error: null, retry };
    case 'error':
      return { status: 'error', data: null, error: snapshot.error, retry };
  }
}

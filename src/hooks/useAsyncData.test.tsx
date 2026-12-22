import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../services/errors';
import { useAsyncData } from './useAsyncData';

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

describe('useAsyncData', () => {
  it('stays idle when key or loader is missing and returns to idle when cleared', async () => {
    const load = vi.fn<(signal: AbortSignal) => Promise<string>>().mockResolvedValue('value');
    type HookProps = { key: string | null; loader: typeof load | null };
    const initialProps: HookProps = { key: null, loader: load };
    const { result, rerender } = renderHook(
      ({ key, loader }: HookProps) => useAsyncData(key, loader),
      { initialProps }
    );

    expect(result.current).toMatchObject({ status: 'idle', data: null, error: null });
    expect(load).not.toHaveBeenCalled();

    rerender({ key: 'item', loader: null });
    expect(result.current).toMatchObject({ status: 'idle', data: null, error: null });
    expect(load).not.toHaveBeenCalled();

    rerender({ key: 'item', loader: load });
    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('success'));

    rerender({ key: null, loader: load });
    expect(result.current).toMatchObject({ status: 'idle', data: null, error: null });
  });

  it('loads data and exposes a retry that starts a fresh attempt', async () => {
    const load = vi
      .fn<(signal: AbortSignal) => Promise<string>>()
      .mockResolvedValueOnce('first')
      .mockResolvedValueOnce('second');
    const { result } = renderHook(() => useAsyncData('item', load));

    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current).toMatchObject({ data: 'first', error: null });
    expect(load).toHaveBeenCalledTimes(1);
    expect(load.mock.calls[0]?.[0]).toBeInstanceOf(AbortSignal);

    act(() => result.current.retry());

    await waitFor(() => expect(result.current.data).toBe('second'));
    expect(result.current).toMatchObject({ status: 'success', error: null });
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('maps unknown failures to network errors and preserves ApiError instances', async () => {
    const unknownLoad = vi.fn(async () => {
      throw new Error('boom');
    });
    const unknownView = renderHook(() => useAsyncData('unknown', unknownLoad));

    await waitFor(() => expect(unknownView.result.current.status).toBe('error'));
    expect(unknownView.result.current.error).toMatchObject({
      kind: 'network',
      message: 'No se pudo conectar con la tienda. Revisa tu conexión e inténtalo de nuevo.',
    });
    unknownView.unmount();

    const httpError = ApiError.http(503);
    const apiLoad = vi.fn(async () => {
      throw httpError;
    });
    const apiView = renderHook(() => useAsyncData('http', apiLoad));

    await waitFor(() => expect(apiView.result.current.status).toBe('error'));
    expect(apiView.result.current.error).toBe(httpError);
  });

  it('ignores aborted rejections and aborts the signal on key change or unmount', async () => {
    const first = createDeferred<string>();
    const load = vi
      .fn<(signal: AbortSignal) => Promise<string>>()
      .mockReturnValueOnce(first.promise);
    const { result, rerender, unmount } = renderHook(
      ({ key }: { key: string }) => useAsyncData(key, load),
      { initialProps: { key: 'first' } }
    );
    const firstSignal = load.mock.calls[0]?.[0];
    expect(firstSignal?.aborted).toBe(false);

    await act(async () => {
      first.reject(ApiError.aborted());
    });

    expect(result.current.status).toBe('loading');
    expect(result.current.error).toBeNull();

    const second = createDeferred<string>();
    load.mockReturnValueOnce(second.promise);
    rerender({ key: 'second' });

    expect(firstSignal?.aborted).toBe(true);
    expect(result.current.status).toBe('loading');

    await act(async () => {
      second.resolve('second-data');
    });

    expect(result.current).toMatchObject({ status: 'success', data: 'second-data' });
    unmount();
    expect(load.mock.calls[1]?.[0]?.aborted).toBe(true);
  });

  it('ignores a stale response after the key changes', async () => {
    const first = createDeferred<string>();
    const second = createDeferred<string>();
    const load = vi
      .fn<(signal: AbortSignal) => Promise<string>>()
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);
    const { result, rerender } = renderHook(({ key }: { key: string }) => useAsyncData(key, load), {
      initialProps: { key: 'first' },
    });

    rerender({ key: 'second' });
    await act(async () => {
      first.resolve('stale');
    });

    expect(result.current.status).toBe('loading');
    expect(result.current.data).toBeNull();

    await act(async () => {
      second.resolve('fresh');
    });

    expect(result.current).toMatchObject({ status: 'success', data: 'fresh' });
  });
});

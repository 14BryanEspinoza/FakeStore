import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { debounce } from './debounce';

describe('debounce', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('runs once with the latest arguments after the delay', () => {
    const callback = vi.fn<(value: string) => void>();
    const debounced = debounce(callback, 300);

    debounced('first');
    vi.advanceTimersByTime(200);
    debounced('second');
    debounced('latest');

    expect(callback).not.toHaveBeenCalled();

    vi.advanceTimersByTime(299);
    expect(callback).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith('latest');
  });

  it('cancels a pending call', () => {
    const callback = vi.fn<() => void>();
    const debounced = debounce(callback, 100);

    debounced();
    debounced.cancel();
    vi.advanceTimersByTime(500);

    expect(callback).not.toHaveBeenCalled();
  });

  it('allows scheduling again after a call fires', () => {
    const callback = vi.fn<(value: number) => void>();
    const debounced = debounce(callback, 50);

    debounced(1);
    vi.advanceTimersByTime(50);
    debounced(2);
    vi.advanceTimersByTime(50);

    expect(callback).toHaveBeenCalledTimes(2);
    expect(callback).toHaveBeenNthCalledWith(1, 1);
    expect(callback).toHaveBeenNthCalledWith(2, 2);
  });
});

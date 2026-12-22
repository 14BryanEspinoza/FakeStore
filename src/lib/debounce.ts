export interface DebouncedFunction<TArgs extends unknown[]> {
  (...args: TArgs): void;
  cancel(): void;
}

export function debounce<TArgs extends unknown[]>(
  callback: (...args: TArgs) => void,
  delayMs: number
): DebouncedFunction<TArgs> {
  let timer: ReturnType<typeof setTimeout> | undefined;

  function cancel(): void {
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
  }

  function debounced(...args: TArgs): void {
    cancel();
    timer = setTimeout(() => {
      timer = undefined;
      callback(...args);
    }, delayMs);
  }

  debounced.cancel = cancel;
  return debounced;
}

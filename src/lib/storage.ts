export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function getLocalStorage(): StorageLike | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readStoredJson(key: string, storage?: StorageLike | null): unknown {
  try {
    const target = storage === undefined ? getLocalStorage() : storage;
    if (!target) return null;
    const raw = target.getItem(key);
    if (raw === null) return null;
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

export function writeStoredJson(
  key: string,
  value: unknown,
  storage?: StorageLike | null
): boolean {
  try {
    const target = storage === undefined ? getLocalStorage() : storage;
    if (!target) return false;
    target.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

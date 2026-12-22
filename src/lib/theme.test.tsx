import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  THEME_STORAGE_KEY,
  applyTheme,
  getInitialTheme,
  isTheme,
  readStoredTheme,
  storeTheme,
} from './theme';

beforeEach(() => {
  window.localStorage.clear();
  delete document.documentElement.dataset.theme;
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('theme helpers', () => {
  it('validates supported theme values', () => {
    expect(isTheme('light')).toBe(true);
    expect(isTheme('dark')).toBe(true);
    expect(isTheme('sepia')).toBe(false);
    expect(isTheme(null)).toBe(false);
    expect(isTheme(undefined)).toBe(false);
  });

  it('reads valid stored themes and ignores invalid or unavailable storage', () => {
    expect(readStoredTheme()).toBeNull();

    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    expect(readStoredTheme()).toBe('dark');

    window.localStorage.setItem(THEME_STORAGE_KEY, 'sepia');
    expect(readStoredTheme()).toBeNull();

    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage unavailable');
    });
    expect(readStoredTheme()).toBeNull();
  });

  it('resolves the initial theme from storage before the document attribute', () => {
    expect(getInitialTheme()).toBe('light');

    document.documentElement.dataset.theme = 'dark';
    expect(getInitialTheme()).toBe('dark');

    window.localStorage.setItem(THEME_STORAGE_KEY, 'light');
    expect(getInitialTheme()).toBe('light');

    window.localStorage.removeItem(THEME_STORAGE_KEY);
    expect(getInitialTheme()).toBe('dark');
  });

  it('applies and stores themes and tolerates storage write failures', () => {
    applyTheme('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');

    storeTheme('light');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota exceeded');
    });
    expect(() => storeTheme('dark')).not.toThrow();
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { THEME_STORAGE_KEY } from '../lib/theme';
import { ThemeToggle } from './ThemeToggle';

beforeEach(() => {
  window.localStorage.clear();
  delete document.documentElement.dataset.theme;
});

describe('ThemeToggle', () => {
  it('defaults to light, applies the theme attribute and persists toggles', async () => {
    const user = userEvent.setup();
    render(<ThemeToggle />);

    const initialButton = screen.getByRole('button', { name: 'Cambiar a tema oscuro' });
    expect(initialButton).toHaveAttribute('title', 'Cambiar a tema oscuro');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    const initialIcon = initialButton.querySelector('svg')?.outerHTML;
    expect(initialIcon).toBeTruthy();

    await user.click(initialButton);

    const toggledButton = screen.getByRole('button', { name: 'Cambiar a tema claro' });
    expect(toggledButton).toHaveAttribute('title', 'Cambiar a tema claro');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(toggledButton.querySelector('svg')?.outerHTML).not.toBe(initialIcon);

    await user.click(toggledButton);

    expect(screen.getByRole('button', { name: 'Cambiar a tema oscuro' })).toBeInTheDocument();
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });

  it('hydrates from stored theme and ignores invalid stored values', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    const storedView = render(<ThemeToggle />);

    expect(screen.getByRole('button', { name: 'Cambiar a tema claro' })).toBeInTheDocument();
    expect(document.documentElement.dataset.theme).toBe('dark');
    storedView.unmount();

    window.localStorage.setItem(THEME_STORAGE_KEY, 'sepia');
    document.documentElement.dataset.theme = 'dark';
    render(<ThemeToggle />);

    expect(screen.getByRole('button', { name: 'Cambiar a tema claro' })).toBeInTheDocument();
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});

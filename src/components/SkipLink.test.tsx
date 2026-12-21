import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp } from '../test/renderApp';

beforeEach(() => {
  window.localStorage.clear();
  vi.stubGlobal('fetch', vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('skip link', () => {
  it('moves focus to the main landmark', async () => {
    const user = userEvent.setup();
    renderApp('/contact');

    const skipLink = screen.getByRole('link', { name: 'Saltar al contenido principal' });
    const main = screen.getByRole('main');

    skipLink.focus();
    expect(skipLink).toHaveFocus();

    await user.click(skipLink);

    expect(main).toHaveFocus();
  });
});

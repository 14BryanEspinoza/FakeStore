import { screen, waitFor, within } from '@testing-library/react';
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

describe('navbar', () => {
  it('toggles the mobile menu, closes on Escape and returns focus to the trigger', async () => {
    const user = userEvent.setup();
    renderApp('/contact');

    const trigger = screen.getByRole('button', { name: 'Abrir menú' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    const mobileNav = screen.getByRole('navigation', { name: 'Navegación móvil' });
    expect(within(mobileNav).getByRole('link', { name: 'Productos' })).toBeInTheDocument();
    expect(within(mobileNav).getByRole('button', { name: 'Mi perfil' })).toBeInTheDocument();

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('navigation', { name: 'Navegación móvil' })).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveFocus();
  });

  it('returns focus to the menu trigger after closing the profile opened from the mobile menu', async () => {
    const user = userEvent.setup();
    renderApp('/contact');

    const trigger = screen.getByRole('button', { name: 'Abrir menú' });
    await user.click(trigger);

    const mobileNav = screen.getByRole('navigation', { name: 'Navegación móvil' });
    await user.click(within(mobileNav).getByRole('button', { name: 'Mi perfil' }));

    expect(await screen.findByRole('dialog', { name: 'Invitado' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Navegación móvil' })).not.toBeInTheDocument();

    await user.keyboard('{Escape}');

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(trigger).toHaveFocus();
  });
});

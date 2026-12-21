import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PROFILE_STORAGE_KEY } from '../lib/profile';
import { renderApp } from '../test/renderApp';

beforeEach(() => {
  window.localStorage.clear();
  vi.stubGlobal('fetch', vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

async function openProfile() {
  const user = userEvent.setup();
  const trigger = screen.getByRole('button', { name: 'Abrir perfil' });
  trigger.focus();
  await user.click(trigger);
  return screen.findByRole('dialog');
}

describe('profile dialog', () => {
  it('shows the default profile, traps focus and closes with Escape restoring focus', async () => {
    const user = userEvent.setup();
    renderApp('/contact');

    const trigger = screen.getByRole('button', { name: 'Abrir perfil' });
    trigger.focus();
    await user.click(trigger);

    const dialog = await screen.findByRole('dialog', { name: 'Invitado' });
    expect(within(dialog).getByText('Invitado')).toBeInTheDocument();
    expect(within(dialog).getByText('invitado@example.com')).toBeInTheDocument();
    expect(within(dialog).getAllByText('Nicaragua').length).toBe(2);
    expect(within(dialog).getByText('+505 8888 8888')).toBeInTheDocument();
    expect(dialog.contains(document.activeElement)).toBe(true);

    const closeButton = within(dialog).getByRole('button', { name: 'Cerrar perfil' });
    const editButton = within(dialog).getByRole('button', { name: 'Editar perfil' });
    expect(closeButton).toHaveFocus();

    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(editButton).toHaveFocus();

    fireEvent.keyDown(document, { key: 'Tab' });
    expect(closeButton).toHaveFocus();

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('closes when clicking the backdrop', async () => {
    renderApp('/contact');

    const dialog = await openProfile();
    const buttons = screen.getAllByRole('button', { name: 'Cerrar perfil' });
    const backdrop = buttons.find((button) => !dialog.contains(button));
    expect(backdrop).toBeDefined();

    if (backdrop) fireEvent.click(backdrop);

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('validates edits and persists them across remounts', async () => {
    const user = userEvent.setup();
    const view = renderApp('/contact');

    const dialog = await openProfile();
    await user.click(within(dialog).getByRole('button', { name: 'Editar perfil' }));

    expect(within(dialog).getByRole('heading', { name: 'Editar perfil' })).toBeInTheDocument();
    const nameInput = within(dialog).getByLabelText('Nombre');
    const emailInput = within(dialog).getByLabelText('Correo electrónico');
    const locationInput = within(dialog).getByLabelText('Ubicación');
    const phoneInput = within(dialog).getByLabelText('Teléfono');
    expect(nameInput).toHaveFocus();

    await user.clear(nameInput);
    await user.clear(emailInput);
    await user.type(emailInput, 'no-es-correo');
    await user.clear(locationInput);
    await user.clear(phoneInput);
    await user.type(phoneInput, '123');
    await user.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }));

    expect(within(dialog).getByRole('alert')).toHaveTextContent(
      'Revisa los campos marcados antes de guardar.'
    );
    expect(
      within(dialog).getByText('Ingresa tu nombre (mínimo 2 caracteres).')
    ).toBeInTheDocument();
    expect(within(dialog).getByText('Ingresa un correo electrónico válido.')).toBeInTheDocument();
    expect(
      within(dialog).getByText('Ingresa tu ubicación (mínimo 2 caracteres).')
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText('Ingresa un teléfono válido (7 a 20 caracteres).')
    ).toBeInTheDocument();
    expect(nameInput).toHaveAttribute('aria-invalid', 'true');
    expect(emailInput).toHaveAttribute('aria-invalid', 'true');
    expect(locationInput).toHaveAttribute('aria-invalid', 'true');
    expect(phoneInput).toHaveAttribute('aria-invalid', 'true');
    expect(window.localStorage.getItem(PROFILE_STORAGE_KEY)).toBeNull();

    await user.type(nameInput, 'Ana María Pérez');
    await user.clear(emailInput);
    await user.type(emailInput, 'ana@example.com');
    await user.type(locationInput, 'León, Nicaragua');
    await user.clear(phoneInput);
    await user.type(phoneInput, '+505 7777 1234');
    await user.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }));

    expect(
      await within(dialog).findByRole('heading', { name: 'Ana María Pérez' })
    ).toBeInTheDocument();
    expect(within(dialog).getByText('Perfil actualizado.')).toBeInTheDocument();
    expect(within(dialog).getByText('ana@example.com')).toBeInTheDocument();
    expect(within(dialog).getAllByText('León, Nicaragua').length).toBe(2);
    expect(within(dialog).getByText('+505 7777 1234')).toBeInTheDocument();
    expect(within(dialog).queryByRole('alert')).not.toBeInTheDocument();

    const saved = JSON.parse(window.localStorage.getItem(PROFILE_STORAGE_KEY) ?? 'null');
    expect(saved).toEqual({
      name: 'Ana María Pérez',
      email: 'ana@example.com',
      location: 'León, Nicaragua',
      phone: '+505 7777 1234',
    });

    await user.click(within(dialog).getByRole('button', { name: 'Cerrar perfil' }));
    await user.click(screen.getByRole('button', { name: 'Abrir perfil' }));

    expect(await screen.findByRole('dialog', { name: 'Ana María Pérez' })).toBeInTheDocument();
    expect(screen.getByText('ana@example.com')).toBeInTheDocument();

    view.unmount();
    renderApp('/contact');
    await user.click(screen.getByRole('button', { name: 'Abrir perfil' }));
    expect(await screen.findByRole('dialog', { name: 'Ana María Pérez' })).toBeInTheDocument();
  });

  it('discards cancelled edits and tolerates corrupt stored profile', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(PROFILE_STORAGE_KEY, '{broken');
    renderApp('/contact');

    const dialog = await openProfile();
    await user.click(within(dialog).getByRole('button', { name: 'Editar perfil' }));
    const nameInput = within(dialog).getByLabelText('Nombre');
    await user.clear(nameInput);
    await user.type(nameInput, 'Otra Persona');
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));

    expect(within(dialog).getByRole('heading', { name: 'Invitado' })).toBeInTheDocument();
    expect(screen.queryByText('Otra Persona')).not.toBeInTheDocument();
    expect(window.localStorage.getItem(PROFILE_STORAGE_KEY)).toBe('{broken');

    await user.click(within(dialog).getByRole('button', { name: 'Editar perfil' }));
    expect(within(dialog).getByLabelText('Nombre')).toHaveValue('Invitado');
  });

  it('updates the profile when another tab writes to storage', async () => {
    renderApp('/contact');
    await openProfile();

    const updated = {
      name: 'Luis Pérez',
      email: 'luis@example.com',
      location: 'Granada, Nicaragua',
      phone: '+505 6666 4321',
    };
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new StorageEvent('storage', { key: PROFILE_STORAGE_KEY }));

    expect(await screen.findByRole('dialog', { name: 'Luis Pérez' })).toBeInTheDocument();
    expect(screen.getByText('luis@example.com')).toBeInTheDocument();
  });
});

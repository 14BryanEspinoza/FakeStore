import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearApiCache } from '../services/api';
import { createMockApi } from '../test/mockApi';
import { renderApp } from '../test/renderApp';

let api: ReturnType<typeof createMockApi>;

beforeEach(() => {
  clearApiCache();
  api = createMockApi();
  vi.stubGlobal('fetch', api.fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('contact page', () => {
  it('validates empty fields and reports accessible errors without network requests', async () => {
    const user = userEvent.setup();
    renderApp('/contact');

    await user.click(screen.getByRole('button', { name: 'Enviar mensaje' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Revisa los campos marcados antes de enviar.'
    );
    expect(screen.getByText('Ingresa tu nombre (mínimo 2 caracteres).')).toBeInTheDocument();
    expect(screen.getByText('Ingresa un correo electrónico válido.')).toBeInTheDocument();
    expect(screen.getByText('Cuéntanos un poco más (mínimo 10 caracteres).')).toBeInTheDocument();

    expect(screen.getByLabelText('Nombre')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Correo electrónico')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Mensaje')).toHaveAttribute('aria-invalid', 'true');
    expect(api.fetchMock).not.toHaveBeenCalled();
  });

  it('rejects an invalid email and accepts a valid submission', async () => {
    const user = userEvent.setup();
    renderApp('/contact');

    const nameInput = screen.getByLabelText('Nombre');
    const emailInput = screen.getByLabelText('Correo electrónico');
    const messageInput = screen.getByLabelText('Mensaje');

    await user.type(nameInput, 'Ana Pérez');
    await user.type(emailInput, 'no-es-correo');
    await user.type(messageInput, 'Quisiera saber más sobre los productos disponibles.');
    await user.click(screen.getByRole('button', { name: 'Enviar mensaje' }));

    expect(screen.getByText('Ingresa un correo electrónico válido.')).toBeInTheDocument();
    expect(screen.queryByText(/Tu mensaje fue validado/)).not.toBeInTheDocument();

    await user.clear(emailInput);
    await user.type(emailInput, 'ana@example.com');

    expect(screen.queryByText('Ingresa un correo electrónico válido.')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Enviar mensaje' }));

    expect(
      screen.getByText(
        '¡Gracias! Tu mensaje fue validado. Esta demostración no envía datos a un servidor.'
      )
    ).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(nameInput).toHaveValue('');
    expect(emailInput).toHaveValue('');
    expect(messageInput).toHaveValue('');
    expect(api.fetchMock).not.toHaveBeenCalled();
  });

  it('clears the success message when the user edits a field again', async () => {
    const user = userEvent.setup();
    renderApp('/contact');

    await user.type(screen.getByLabelText('Nombre'), 'Ana Pérez');
    await user.type(screen.getByLabelText('Correo electrónico'), 'ana@example.com');
    await user.type(
      screen.getByLabelText('Mensaje'),
      'Quisiera saber más sobre los productos disponibles.'
    );
    await user.click(screen.getByRole('button', { name: 'Enviar mensaje' }));
    expect(screen.getByText(/Tu mensaje fue validado/)).toBeInTheDocument();

    await user.type(screen.getByLabelText('Nombre'), 'A');
    expect(screen.queryByText(/Tu mensaje fue validado/)).not.toBeInTheDocument();
  });
});

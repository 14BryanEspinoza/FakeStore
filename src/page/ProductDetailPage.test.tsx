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

describe('product detail', () => {
  it('renders the product, adds it to the cart and navigates back to products', async () => {
    const user = userEvent.setup();
    renderApp('/products/1');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Fjallraven - Foldsack No. 1 Backpack, Fits 15 Laptops',
      })
    ).toBeInTheDocument();
    expect(screen.getByText('Ropa de hombre')).toBeInTheDocument();
    expect(screen.getByText('$109.95')).toBeInTheDocument();
    expect(screen.getByText('3.9')).toBeInTheDocument();
    expect(screen.getByText(/Your perfect pack for everyday use/)).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: 'Fjallraven - Foldsack No. 1 Backpack, Fits 15 Laptops' })
    ).toHaveAttribute('src', 'https://fakestoreapi.com/img/81fPKd-2AYL._AC_SL1500_t.png');
    expect(screen.getByText('Carrito: 0 productos')).toBeInTheDocument();

    const addButton = screen.getByRole('button', { name: 'Agregar al carrito' });
    await user.click(addButton);

    expect(screen.getByText('Carrito: 1 producto')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Fjallraven - Foldsack No. 1 Backpack, Fits 15 Laptops agregado al carrito. Tienes 1 producto en el carrito.'
      )
    ).toBeInTheDocument();

    await user.click(addButton);
    expect(screen.getByText('Carrito: 2 productos')).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Volver a productos' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Productos' })).toBeInTheDocument();
    expect(await screen.findByText('20 productos')).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/products');
  });

  it('navigates from a product card to its detail', async () => {
    const user = userEvent.setup();
    renderApp('/');

    await screen.findByText('20 productos');
    await user.click(
      screen.getByRole('link', {
        name: 'Ver detalle de Fjallraven - Foldsack No. 1 Backpack, Fits 15 Laptops',
      })
    );

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Fjallraven - Foldsack No. 1 Backpack, Fits 15 Laptops',
      })
    ).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/products/1');
  });

  it('shows a product not-found state for an empty product response', async () => {
    renderApp('/products/999');

    expect(
      await screen.findByRole('heading', { name: 'No encontramos este producto' })
    ).toBeInTheDocument();
    expect(screen.getByText('Error 404')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver todos los productos' })).toHaveAttribute(
      'href',
      '/products'
    );
    expect(api.fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each(['abc', '0'])('resolves invalid id "%s" without network requests', async (id) => {
    renderApp(`/products/${id}`);

    expect(
      await screen.findByRole('heading', { name: 'No encontramos este producto' })
    ).toBeInTheDocument();
    expect(api.fetchMock).not.toHaveBeenCalled();
  });

  it('renders a 404 page for unknown routes', async () => {
    renderApp('/ruta-inexistente');

    expect(
      await screen.findByRole('heading', { name: 'Página no encontrada' })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir al inicio' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Ver productos' })).toHaveAttribute(
      'href',
      '/products'
    );
    expect(api.fetchMock).not.toHaveBeenCalled();
  });
});

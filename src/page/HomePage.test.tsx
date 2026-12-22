import { StrictMode } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { clearApiCache } from '../services/api';
import { createMockApi, countRequests } from '../test/mockApi';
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

describe('catalog', () => {
  it('loads products and categories once, showing skeletons first', async () => {
    renderApp('/');

    expect(screen.getByText('Cargando productos…')).toBeInTheDocument();
    expect(screen.getByText('Cargando categorías…')).toBeInTheDocument();

    expect(await screen.findByText('20 productos')).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', {
        level: 3,
        name: 'Fjallraven - Foldsack No. 1 Backpack, Fits 15 Laptops',
      })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Electrónica' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Joyería' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ropa de hombre' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ropa de mujer' })).toBeInTheDocument();
    expect(screen.getAllByText('$109.95').length).toBeGreaterThan(0);

    expect(countRequests(api.fetchMock)).toEqual({ products: 1, categories: 1 });
  });

  it('searches with debounce, updates the URL and clears the query', async () => {
    const user = userEvent.setup();
    renderApp('/');

    await screen.findByText('20 productos');
    const searchInput = screen.getByRole('searchbox', { name: 'Buscar productos' });

    expect(searchInput).toHaveValue('');

    await user.type(searchInput, 'backpack');

    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/?q=backpack'), {
      timeout: 2000,
    });
    expect(await screen.findByText('1 producto')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        level: 3,
        name: 'Fjallraven - Foldsack No. 1 Backpack, Fits 15 Laptops',
      })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Limpiar búsqueda' }));

    await waitFor(() => expect(screen.getByText('20 productos')).toBeInTheDocument());
    expect(screen.getByTestId('location')).toHaveTextContent('/');
    expect(searchInput).toHaveValue('');
  });

  it('filters by category from the URL and toggles the active button', async () => {
    const user = userEvent.setup();
    renderApp('/');

    await screen.findByText('20 productos');
    const electronics = screen.getByRole('button', { name: 'Electrónica' });

    expect(electronics).toHaveAttribute('aria-pressed', 'false');

    await user.click(electronics);

    expect(electronics).toHaveAttribute('aria-pressed', 'true');
    expect(await screen.findByText('6 productos')).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/?category=electronics');
    expect(screen.queryByText('Mens Cotton Jacket')).not.toBeInTheDocument();

    await user.click(electronics);

    expect(electronics).toHaveAttribute('aria-pressed', 'false');
    expect(await screen.findByText('20 productos')).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/');
  });

  it('hydrates query and category from the URL and combines both filters', async () => {
    renderApp('/?q=ssd&category=electronics');

    expect(await screen.findByText('2 productos')).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: 'Buscar productos' })).toHaveValue('ssd');
    expect(screen.getByRole('button', { name: 'Electrónica' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(
      screen.getByRole('heading', {
        level: 3,
        name: 'SanDisk SSD PLUS 1TB Internal SSD - SATA III 6 Gb/s',
      })
    ).toBeInTheDocument();
  });

  it('shows the empty state and clears filters', async () => {
    const user = userEvent.setup();
    renderApp('/?q=no-existe');

    expect(
      await screen.findByRole('heading', { name: 'No encontramos productos' })
    ).toBeInTheDocument();
    expect(screen.getByText('0 productos')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Limpiar filtros' }));

    expect(await screen.findByText('20 productos')).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: 'Buscar productos' })).toHaveValue('');
    expect(screen.getByTestId('location')).toHaveTextContent('/');
  });

  it('renders the products route with the shared catalog', async () => {
    renderApp('/products');

    expect(await screen.findByRole('heading', { level: 1, name: 'Productos' })).toBeInTheDocument();
    expect(await screen.findByText('20 productos')).toBeInTheDocument();
    expect(countRequests(api.fetchMock)).toEqual({ products: 1, categories: 1 });
  });

  it('shows an error with retry when products fail', async () => {
    const user = userEvent.setup();
    api = createMockApi({ productsErrorStatus: 400 });
    vi.stubGlobal('fetch', api.fetchMock);
    renderApp('/products');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('La tienda respondió con un error (HTTP 400).');

    api.state.productsErrorStatus = null;
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByText('20 productos')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('loads the catalog under StrictMode without surfacing aborted requests', async () => {
    render(
      <StrictMode>
        <MemoryRouter initialEntries={['/']}>
          <App />
        </MemoryRouter>
      </StrictMode>
    );

    expect(await screen.findByText('20 productos')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        level: 3,
        name: 'Fjallraven - Foldsack No. 1 Backpack, Fits 15 Laptops',
      })
    ).toBeInTheDocument();
  });

  it('keeps products visible when categories fail and retries them', async () => {
    const user = userEvent.setup();
    api = createMockApi({ categoriesErrorStatus: 400 });
    vi.stubGlobal('fetch', api.fetchMock);
    renderApp('/');

    expect(await screen.findByText('20 productos')).toBeInTheDocument();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'La tienda respondió con un error (HTTP 400).'
    );

    api.state.categoriesErrorStatus = null;
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByRole('button', { name: 'Electrónica' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

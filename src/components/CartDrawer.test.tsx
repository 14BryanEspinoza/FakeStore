import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import productFixture from '../lib/__fixtures__/product.json';
import { CART_STORAGE_KEY } from '../lib/cartStorage';
import { productSchema } from '../lib/schemas';
import { clearApiCache } from '../services/api';
import { createMockApi } from '../test/mockApi';
import { renderApp } from '../test/renderApp';

let api: ReturnType<typeof createMockApi>;

const FIRST_TITLE = 'Fjallraven - Foldsack No. 1 Backpack, Fits 15 Laptops';
const THIRD_TITLE = 'Mens Cotton Jacket';

beforeEach(() => {
  clearApiCache();
  window.localStorage.clear();
  api = createMockApi();
  vi.stubGlobal('fetch', api.fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('cart drawer', () => {
  it('opens with Buy Now, traps focus and restores it on Escape', async () => {
    const user = userEvent.setup();
    renderApp('/products/1');

    await screen.findByRole('heading', { level: 1, name: FIRST_TITLE });
    const buyNow = screen.getByRole('button', { name: 'Comprar ahora' });
    buyNow.focus();
    await user.click(buyNow);

    const dialog = await screen.findByRole('dialog', { name: 'Tu carrito' });
    expect(within(dialog).getByText(FIRST_TITLE)).toBeInTheDocument();
    expect(within(dialog).getByText('1 producto')).toBeInTheDocument();
    expect(within(dialog).getAllByText('$109.95').length).toBeGreaterThan(0);
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(within(dialog).getByRole('button', { name: 'Cerrar carrito' })).toHaveFocus();

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(buyNow).toHaveFocus();
  });

  it('wraps keyboard focus inside the dialog', async () => {
    const user = userEvent.setup();
    renderApp('/products/1');

    await screen.findByRole('heading', { level: 1, name: FIRST_TITLE });
    await user.click(screen.getByRole('button', { name: 'Comprar ahora' }));

    const dialog = await screen.findByRole('dialog', { name: 'Tu carrito' });
    const closeButton = within(dialog).getByRole('button', { name: 'Cerrar carrito' });
    const lastButton = within(dialog).getByRole('button', { name: 'Finalizar compra' });

    closeButton.focus();
    const shiftTab = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true });
    document.dispatchEvent(shiftTab);
    expect(lastButton).toHaveFocus();

    lastButton.focus();
    const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true });
    document.dispatchEvent(tab);
    expect(closeButton).toHaveFocus();
  });

  it('updates quantities, removes items and clears the cart', async () => {
    const user = userEvent.setup();
    renderApp('/');

    await screen.findByText('20 productos');
    await user.click(screen.getByRole('button', { name: `Agregar al carrito: ${FIRST_TITLE}` }));
    await user.click(screen.getByRole('button', { name: `Agregar al carrito: ${THIRD_TITLE}` }));

    const cartButton = await screen.findByRole('button', { name: 'Carrito: 2 productos' });
    await user.click(cartButton);

    const dialog = await screen.findByRole('dialog', { name: 'Tu carrito' });
    expect(within(dialog).getByText(THIRD_TITLE)).toBeInTheDocument();
    expect(within(dialog).getByText('$165.94')).toBeInTheDocument();

    await user.click(
      within(dialog).getByRole('button', { name: `Aumentar cantidad de ${FIRST_TITLE}` })
    );

    expect(within(dialog).getByText('3 productos')).toBeInTheDocument();
    expect(within(dialog).getByText('$275.89')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Carrito: 3 productos' })).toBeInTheDocument();

    const decrease = within(dialog).getByRole('button', {
      name: `Disminuir cantidad de ${FIRST_TITLE}`,
    });
    await user.click(decrease);
    expect(within(dialog).getByText('2 productos')).toBeInTheDocument();
    expect(decrease).toBeDisabled();

    await user.click(
      within(dialog).getByRole('button', { name: `Quitar ${THIRD_TITLE} del carrito` })
    );
    expect(within(dialog).queryByText(THIRD_TITLE)).not.toBeInTheDocument();
    expect(within(dialog).getByText('1 producto')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Vaciar carrito' }));
    expect(within(dialog).getByText('Tu carrito está vacío')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Carrito: 0 productos' })).toBeInTheDocument();
    await waitFor(() => expect(window.localStorage.getItem(CART_STORAGE_KEY)).toBe('[]'));

    await user.click(within(dialog).getByRole('button', { name: 'Cerrar carrito' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('completes a simulated checkout with a summary and empties the cart', async () => {
    const user = userEvent.setup();
    renderApp('/products/1');

    await screen.findByRole('heading', { level: 1, name: FIRST_TITLE });
    const addButton = screen.getByRole('button', { name: 'Agregar al carrito' });
    await user.click(addButton);
    await user.click(addButton);
    await user.click(screen.getByRole('button', { name: 'Carrito: 2 productos' }));

    const dialog = await screen.findByRole('dialog', { name: 'Tu carrito' });
    await user.click(within(dialog).getByRole('button', { name: 'Finalizar compra' }));

    expect(
      within(dialog).getByRole('heading', { level: 2, name: 'Confirmar compra' })
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(/Esta es una compra simulada: no se realizará ningún cobro real/)
    ).toBeInTheDocument();
    expect(within(dialog).getByText('2 × $109.95')).toBeInTheDocument();
    expect(within(dialog).getAllByText('$219.90').length).toBe(2);

    await user.click(within(dialog).getByRole('button', { name: 'Volver al carrito' }));
    expect(
      within(dialog).getByRole('heading', { level: 2, name: 'Tu carrito' })
    ).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Finalizar compra' }));
    await user.click(within(dialog).getByRole('button', { name: 'Confirmar compra' }));

    expect(
      within(dialog).getByRole('heading', { level: 2, name: 'Compra confirmada' })
    ).toBeInTheDocument();
    expect(within(dialog).getByRole('status')).toHaveTextContent(
      'Compra simulada confirmada por $219.90 (2 productos). No se realizó ningún cobro real ni envío de datos.'
    );
    expect(screen.getByRole('button', { name: 'Carrito: 0 productos' })).toBeInTheDocument();
    await waitFor(() => expect(window.localStorage.getItem(CART_STORAGE_KEY)).toBe('[]'));
    expect(
      screen.getByText('Compra simulada confirmada por $219.90. Gracias por tu preferencia.')
    ).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Carrito: 0 productos' }));
    const emptyDialog = await screen.findByRole('dialog', { name: 'Tu carrito' });
    expect(within(emptyDialog).getByText('Tu carrito está vacío')).toBeInTheDocument();
  });

  it('persists the cart across remounts and ignores corrupt storage', async () => {
    const user = userEvent.setup();
    const view = renderApp('/products/1');

    await screen.findByRole('heading', { level: 1, name: FIRST_TITLE });
    await user.click(screen.getByRole('button', { name: 'Agregar al carrito' }));
    expect(await screen.findByRole('button', { name: 'Carrito: 1 producto' })).toBeInTheDocument();

    await waitFor(() => {
      const stored = JSON.parse(window.localStorage.getItem(CART_STORAGE_KEY) ?? '[]');
      expect(stored).toHaveLength(1);
      expect(stored[0]).toMatchObject({ quantity: 1, product: { id: 1 } });
    });

    view.unmount();
    const persistedView = renderApp('/products/1');
    expect(screen.getByRole('button', { name: 'Carrito: 1 producto' })).toBeInTheDocument();
    persistedView.unmount();

    window.localStorage.setItem(CART_STORAGE_KEY, '{broken');
    const corruptView = renderApp('/');
    expect(screen.getByRole('button', { name: 'Carrito: 0 productos' })).toBeInTheDocument();
    expect(await screen.findByText('20 productos')).toBeInTheDocument();
    corruptView.unmount();

    window.localStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify([{ product: { id: 1 }, quantity: 1 }])
    );
    renderApp('/contact');
    expect(screen.getByRole('button', { name: 'Carrito: 0 productos' })).toBeInTheDocument();
  });

  it('syncs the cart from another tab through the storage event', async () => {
    renderApp('/');
    await screen.findByText('20 productos');
    expect(screen.getByRole('button', { name: 'Carrito: 0 productos' })).toBeInTheDocument();

    window.localStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify([{ product: productSchema.parse(productFixture), quantity: 2 }])
    );
    window.dispatchEvent(new StorageEvent('storage', { key: CART_STORAGE_KEY }));

    expect(await screen.findByRole('button', { name: 'Carrito: 2 productos' })).toBeInTheDocument();
  });
});

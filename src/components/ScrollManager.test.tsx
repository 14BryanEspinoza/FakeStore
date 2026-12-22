import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ScrollManager } from './ScrollManager';

afterEach(() => {
  vi.restoreAllMocks();
});

function ScrollHarness() {
  return (
    <>
      <ScrollManager />
      <Link to='/products'>Productos</Link>
      <Link to='/#section'>Sección</Link>
      <Link to='/missing#absent'>Destino ausente</Link>
      <div id='section'>Contenido de la sección</div>
    </>
  );
}

describe('ScrollManager', () => {
  it('scrolls to top on pathname changes and to the target on hash changes', async () => {
    const user = userEvent.setup();
    const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const scrollIntoViewSpy = vi
      .spyOn(HTMLElement.prototype, 'scrollIntoView')
      .mockImplementation(() => {});

    render(
      <MemoryRouter initialEntries={['/']}>
        <ScrollHarness />
      </MemoryRouter>
    );

    expect(scrollToSpy).toHaveBeenCalledWith(0, 0);
    expect(scrollIntoViewSpy).not.toHaveBeenCalled();

    scrollToSpy.mockClear();
    await user.click(screen.getByRole('link', { name: 'Productos' }));

    expect(scrollToSpy).toHaveBeenCalledWith(0, 0);
    expect(scrollIntoViewSpy).not.toHaveBeenCalled();

    scrollToSpy.mockClear();
    scrollIntoViewSpy.mockClear();
    await user.click(screen.getByRole('link', { name: 'Sección' }));

    expect(scrollIntoViewSpy).toHaveBeenCalledTimes(1);
    expect(scrollIntoViewSpy.mock.contexts[0]).toBe(document.getElementById('section'));
    expect(scrollToSpy).not.toHaveBeenCalled();

    scrollToSpy.mockClear();
    scrollIntoViewSpy.mockClear();
    await user.click(screen.getByRole('link', { name: 'Destino ausente' }));

    expect(scrollIntoViewSpy).not.toHaveBeenCalled();
    expect(scrollToSpy).toHaveBeenCalledWith(0, 0);
  });
});

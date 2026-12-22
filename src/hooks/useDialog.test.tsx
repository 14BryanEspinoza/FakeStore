import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getFocusableElements, useDialog } from './useDialog';

afterEach(() => {
  document.body.style.overflow = '';
});

interface DialogHarnessProps {
  onClose?: () => void;
  showFocusable?: boolean;
  getReturnFocus?: () => HTMLElement | null;
}

function DialogHarness({
  onClose = () => {},
  showFocusable = true,
  getReturnFocus,
}: DialogHarnessProps) {
  const containerRef = useDialog<HTMLDivElement>(onClose, getReturnFocus);

  return (
    <div ref={containerRef} role='dialog' tabIndex={-1} data-testid='dialog'>
      {showFocusable ? (
        <>
          <button type='button'>Primero</button>
          <button type='button' disabled>
            Deshabilitado
          </button>
          <button type='button'>Último</button>
        </>
      ) : null}
    </div>
  );
}

describe('useDialog', () => {
  it('focuses the first focusable element, locks body scroll and restores focus on unmount', () => {
    const trigger = document.createElement('button');
    trigger.textContent = 'Abrir';
    document.body.appendChild(trigger);
    trigger.focus();
    document.body.style.overflow = 'auto';

    const { unmount } = render(<DialogHarness />);
    const dialog = screen.getByTestId('dialog');

    expect(screen.getByRole('button', { name: 'Primero' })).toHaveFocus();
    expect(document.body.style.overflow).toBe('hidden');
    expect(getFocusableElements(dialog).map((element) => element.textContent)).toEqual([
      'Primero',
      'Último',
    ]);

    unmount();

    expect(document.body.style.overflow).toBe('auto');
    expect(trigger).toHaveFocus();
    trigger.remove();
  });

  it('wraps focus into the dialog when focus is outside the container', () => {
    render(<DialogHarness />);
    const first = screen.getByRole('button', { name: 'Primero' });
    const last = screen.getByRole('button', { name: 'Último' });
    const outside = document.createElement('button');
    document.body.appendChild(outside);

    outside.focus();
    expect(outside).toHaveFocus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(first).toHaveFocus();

    outside.focus();
    expect(outside).toHaveFocus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(last).toHaveFocus();

    outside.remove();
  });

  it('focuses the container when there are no focusable elements', () => {
    render(<DialogHarness showFocusable={false} />);
    const dialog = screen.getByTestId('dialog');
    const outside = document.createElement('button');
    document.body.appendChild(outside);

    expect(dialog).toHaveFocus();
    outside.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(dialog).toHaveFocus();

    outside.remove();
  });

  it('closes on Escape with the latest callback and ignores other keys', () => {
    const firstClose = vi.fn();
    const secondClose = vi.fn();
    const { rerender } = render(<DialogHarness onClose={firstClose} />);

    rerender(<DialogHarness onClose={secondClose} />);
    fireEvent.keyDown(document, { key: 'Enter' });

    expect(firstClose).not.toHaveBeenCalled();
    expect(secondClose).not.toHaveBeenCalled();

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(secondClose).toHaveBeenCalledTimes(1);
    expect(firstClose).not.toHaveBeenCalled();
  });

  it('uses a custom return focus target on unmount', () => {
    const returnTarget = document.createElement('button');
    document.body.appendChild(returnTarget);

    const { unmount } = render(<DialogHarness getReturnFocus={() => returnTarget} />);
    unmount();

    expect(returnTarget).toHaveFocus();
    returnTarget.remove();
  });
});

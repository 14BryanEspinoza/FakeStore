import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { LuMinus, LuPlus, LuShoppingCart, LuTrash2, LuX } from 'react-icons/lu';
import { Link } from 'react-router-dom';
import { useCart } from '../hooks/useCart';
import { useDialog } from '../hooks/useDialog';
import { CART_MAX_QUANTITY, getCartTotal } from '../lib/cart';
import { formatPrice } from '../lib/formatters';
import { Button } from './Button';
import { buttonClasses } from './buttonStyles';

export const CartDrawer = () => {
  const { isOpen } = useCart();

  if (!isOpen) return null;

  return createPortal(<CartDrawerDialog />, document.body);
};

type DrawerStage = 'cart' | 'checkout' | 'confirmed';

function CartDrawerDialog() {
  const {
    items,
    itemCount,
    total,
    incrementItem,
    decrementItem,
    removeItem,
    clearCart,
    checkout,
    closeCart,
  } = useCart();
  const [stage, setStage] = useState<DrawerStage>('cart');
  const [confirmed, setConfirmed] = useState({ total: 0, count: 0 });
  const dialogRef = useDialog<HTMLDivElement>(closeCart);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const previousStageRef = useRef<DrawerStage>(stage);

  useEffect(() => {
    if (previousStageRef.current === stage) return;
    previousStageRef.current = stage;
    headingRef.current?.focus();
  }, [stage]);

  useEffect(() => {
    if (stage === 'checkout' && items.length === 0) setStage('cart');
  }, [items.length, stage]);

  const itemLabel = itemCount === 1 ? '1 producto' : `${itemCount} productos`;
  const headingText =
    stage === 'cart'
      ? 'Tu carrito'
      : stage === 'checkout'
        ? 'Confirmar compra'
        : 'Compra confirmada';

  const handleConfirm = () => {
    setConfirmed({ total, count: itemCount });
    checkout(total);
    setStage('confirmed');
  };

  return (
    <div className='fixed inset-0 z-50 flex justify-end'>
      <button
        type='button'
        tabIndex={-1}
        aria-label='Cerrar carrito'
        className='absolute inset-0 bg-overlay'
        onClick={closeCart}
      ></button>
      <div
        ref={dialogRef}
        role='dialog'
        aria-modal='true'
        aria-labelledby='cart-title'
        tabIndex={-1}
        className='relative z-10 flex h-full w-full max-w-md flex-col border-l border-border bg-surface shadow-card'
      >
        <div className='flex items-center justify-between gap-3 border-b border-border p-5'>
          <div>
            <h2
              id='cart-title'
              ref={headingRef}
              tabIndex={-1}
              className='font-display text-xl font-semibold text-foreground outline-none'
            >
              {headingText}
            </h2>
            {stage === 'cart' ? <p className='mt-1 text-sm text-muted'>{itemLabel}</p> : null}
          </div>
          <Button variant='icon' aria-label='Cerrar carrito' onClick={closeCart}>
            <LuX aria-hidden='true' className='size-5' />
          </Button>
        </div>

        <div className='flex-1 overflow-y-auto p-5'>
          {stage === 'cart' && items.length === 0 ? (
            <div className='py-10 text-center'>
              <LuShoppingCart aria-hidden='true' className='mx-auto size-10 text-muted' />
              <p className='mt-4 font-medium text-foreground'>Tu carrito está vacío</p>
              <p className='mt-1 text-sm text-muted'>
                Agrega productos desde el catálogo para verlos aquí.
              </p>
              <Link to='/products' onClick={closeCart} className={buttonClasses('primary', 'mt-5')}>
                Explorar productos
              </Link>
            </div>
          ) : null}

          {stage === 'cart' && items.length > 0 ? (
            <ul className='divide-y divide-border'>
              {items.map(({ product, quantity }) => (
                <li key={product.id} className='flex gap-4 py-4 first:pt-0'>
                  <img
                    src={product.image}
                    alt=''
                    width={64}
                    height={64}
                    loading='lazy'
                    className='aspect-square size-16 shrink-0 rounded-field border border-border bg-white object-contain p-1'
                  />
                  <div className='min-w-0 flex-1'>
                    <h3 className='text-sm font-semibold text-foreground' lang='en'>
                      <Link
                        to={`/products/${product.id}`}
                        onClick={closeCart}
                        className='inline-flex min-h-11 items-center rounded-sm transition-colors hover:text-accent-text'
                      >
                        {product.title}
                      </Link>
                    </h3>
                    <p className='mt-1 text-sm text-muted'>{formatPrice(product.price)} c/u</p>
                    <div className='mt-2 flex flex-wrap items-center gap-2'>
                      <Button
                        variant='icon'
                        aria-label={`Disminuir cantidad de ${product.title}`}
                        disabled={quantity <= 1}
                        onClick={() => decrementItem(product.id)}
                      >
                        <LuMinus aria-hidden='true' className='size-4' />
                      </Button>
                      <span className='min-w-6 text-center text-sm font-medium text-foreground'>
                        {quantity}
                      </span>
                      <Button
                        variant='icon'
                        aria-label={`Aumentar cantidad de ${product.title}`}
                        disabled={quantity >= CART_MAX_QUANTITY}
                        onClick={() => incrementItem(product.id)}
                      >
                        <LuPlus aria-hidden='true' className='size-4' />
                      </Button>
                      <Button
                        variant='danger'
                        className='ml-auto'
                        aria-label={`Quitar ${product.title} del carrito`}
                        onClick={() => removeItem(product.id)}
                      >
                        <LuTrash2 aria-hidden='true' className='size-4' />
                        Quitar
                      </Button>
                    </div>
                    <p className='mt-2 text-right text-sm font-semibold text-foreground'>
                      {formatPrice(getCartTotal([{ product, quantity }]))}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : null}

          {stage === 'checkout' ? (
            <div>
              <p className='text-sm text-muted'>
                Revisa tu pedido antes de confirmar. Esta es una compra simulada: no se realizará
                ningún cobro real ni envío de datos.
              </p>
              <ul className='mt-4 divide-y divide-border rounded-card border border-border'>
                {items.map(({ product, quantity }) => (
                  <li key={product.id} className='flex items-start justify-between gap-3 p-3'>
                    <div className='min-w-0'>
                      <p className='text-sm font-medium text-foreground' lang='en'>
                        {product.title}
                      </p>
                      <p className='mt-0.5 text-xs text-muted'>
                        {quantity} × {formatPrice(product.price)}
                      </p>
                    </div>
                    <p className='shrink-0 text-sm font-semibold text-foreground'>
                      {formatPrice(getCartTotal([{ product, quantity }]))}
                    </p>
                  </li>
                ))}
              </ul>
              <dl className='mt-4 flex items-center justify-between border-t border-border pt-4'>
                <dt className='font-medium text-foreground'>Total</dt>
                <dd className='font-display text-2xl font-bold text-foreground'>
                  {formatPrice(total)}
                </dd>
              </dl>
            </div>
          ) : null}

          {stage === 'confirmed' ? (
            <div className='rounded-card border border-border bg-surface-muted p-5 text-center'>
              <p className='font-display text-lg font-semibold text-foreground'>
                ¡Gracias por tu compra!
              </p>
              <p role='status' className='mt-2 text-sm text-muted'>
                Compra simulada confirmada por {formatPrice(confirmed.total)} ({confirmed.count}{' '}
                {confirmed.count === 1 ? 'producto' : 'productos'}). No se realizó ningún cobro real
                ni envío de datos.
              </p>
              <Button className='mt-4' onClick={closeCart}>
                Cerrar
              </Button>
            </div>
          ) : null}
        </div>

        {stage === 'cart' && items.length > 0 ? (
          <div className='border-t border-border p-5'>
            <div className='flex items-center justify-between gap-3'>
              <p className='font-medium text-foreground'>Total</p>
              <p className='font-display text-2xl font-bold text-foreground'>
                {formatPrice(total)}
              </p>
            </div>
            <div className='mt-4 flex flex-wrap gap-2'>
              <Button variant='secondary' className='flex-1' onClick={clearCart}>
                Vaciar carrito
              </Button>
              <Button className='flex-1' onClick={() => setStage('checkout')}>
                Finalizar compra
              </Button>
            </div>
          </div>
        ) : null}

        {stage === 'checkout' ? (
          <div className='flex flex-wrap gap-2 border-t border-border p-5'>
            <Button variant='secondary' className='flex-1' onClick={() => setStage('cart')}>
              Volver al carrito
            </Button>
            <Button className='flex-1' onClick={handleConfirm}>
              Confirmar compra
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

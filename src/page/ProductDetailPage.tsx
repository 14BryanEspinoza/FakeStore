import { LuArrowLeft, LuShoppingCart, LuStar } from 'react-icons/lu';
import { Link, useParams } from 'react-router-dom';
import { Button } from '../components';
import { buttonClasses } from '../components/buttonStyles';
import { useCart, useProduct } from '../hooks';
import { parseProductId } from '../lib/catalog';
import { formatCategory, formatPrice, formatRating } from '../lib/formatters';

export default function ProductDetailPage() {
  const { id: idParam } = useParams();
  const id = parseProductId(idParam);
  const { status, data: product, error, retry } = useProduct(id);
  const { addItem, buyNow } = useCart();

  return (
    <section className='mx-auto w-full max-w-6xl px-4 py-10 sm:px-6'>
      <Link
        to='/products'
        className='inline-flex min-h-11 items-center gap-2 rounded-full text-sm font-medium text-muted transition-colors hover:text-foreground'
      >
        <LuArrowLeft aria-hidden='true' className='size-4' />
        Volver a productos
      </Link>

      {status === 'idle' || status === 'loading' ? (
        <div className='mt-6 grid gap-8 lg:grid-cols-2' aria-busy='true'>
          <p role='status' className='sr-only'>
            Cargando producto…
          </p>
          <div
            aria-hidden='true'
            className='aspect-square animate-pulse rounded-card border border-border bg-surface-muted'
          />
          <div aria-hidden='true' className='flex flex-col gap-4'>
            <div className='h-5 w-24 animate-pulse rounded-full bg-surface-muted' />
            <div className='h-10 w-4/5 animate-pulse rounded-full bg-surface-muted' />
            <div className='h-6 w-32 animate-pulse rounded-full bg-surface-muted' />
            <div className='h-24 w-full animate-pulse rounded-card bg-surface-muted' />
            <div className='h-12 w-48 animate-pulse rounded-full bg-surface-muted' />
          </div>
        </div>
      ) : null}

      {status === 'error' && error.kind === 'not-found' ? (
        <div className='mt-8 max-w-xl rounded-card border border-border bg-surface p-8 shadow-card'>
          <p className='font-display text-sm font-semibold tracking-[0.25em] text-muted uppercase'>
            Error 404
          </p>
          <h1 className='mt-2 font-display text-3xl font-bold text-foreground'>
            No encontramos este producto
          </h1>
          <p className='mt-2 text-muted'>
            El producto que buscas no existe o ya no está disponible en el catálogo.
          </p>
          <Link to='/products' className={buttonClasses('primary', 'mt-6')}>
            Ver todos los productos
          </Link>
        </div>
      ) : null}

      {status === 'error' && error.kind !== 'not-found' ? (
        <div className='mt-8 max-w-xl rounded-card border border-border bg-surface p-8 shadow-card'>
          <p role='alert' className='text-sm text-danger'>
            {error.message}
          </p>
          <Button variant='secondary' className='mt-4' onClick={retry}>
            Reintentar
          </Button>
        </div>
      ) : null}

      {status === 'success' ? (
        <article className='mt-6 grid gap-8 lg:grid-cols-2 lg:items-start'>
          <div className='flex aspect-square items-center justify-center rounded-card border border-border bg-white p-8 shadow-card'>
            <img
              src={product.image}
              alt={product.title}
              lang='en'
              width={600}
              height={600}
              decoding='async'
              fetchPriority='high'
              className='aspect-square h-full w-full object-contain'
            />
          </div>
          <div>
            <p className='inline-flex rounded-full bg-accent-subtle px-3 py-1 text-xs font-medium text-accent-text'>
              {formatCategory(product.category)}
            </p>
            <h1
              lang='en'
              className='mt-3 font-display text-3xl leading-tight font-bold text-foreground sm:text-4xl'
            >
              {product.title}
            </h1>
            <div className='mt-4 flex flex-wrap items-center gap-4'>
              <p className='flex items-center gap-1 text-muted'>
                <LuStar aria-hidden='true' className='size-4 fill-current text-amber-500' />
                <span className='font-medium text-foreground'>
                  {formatRating(product.rating.rate)}
                </span>
                <span>({product.rating.count})</span>
                <span className='sr-only'> de 5 estrellas</span>
              </p>
              <p className='font-display text-3xl font-bold text-foreground'>
                {formatPrice(product.price)}
              </p>
            </div>
            <div className='mt-6 border-t border-border pt-6'>
              <h2 className='font-display text-lg font-semibold text-foreground'>Descripción</h2>
              <p className='mt-2 leading-relaxed text-muted' lang='en'>
                {product.description}
              </p>
            </div>
            <div className='mt-8 flex flex-wrap gap-3'>
              <Button onClick={() => addItem(product)}>
                <LuShoppingCart aria-hidden='true' className='size-4' />
                Agregar al carrito
              </Button>
              <Button variant='secondary' onClick={() => buyNow(product)}>
                Comprar ahora
              </Button>
            </div>
          </div>
        </article>
      ) : null}
    </section>
  );
}

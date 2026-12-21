import { useMemo } from 'react';
import { Button, ProductCard } from '../components';
import { useProducts } from '../hooks';
import { useCatalogFilters } from '../hooks/useCatalogFilters';
import { hasCatalogFilters } from '../lib/catalog';
import { filterProducts } from '../lib/search';

const SKELETON_ITEMS = [0, 1, 2, 3, 4, 5];

export const Products = () => {
  const { status, data: products, error, retry } = useProducts();
  const filters = useCatalogFilters();
  const { query, category, clearFilters } = filters;

  const filteredProducts = useMemo(
    () => (products ? filterProducts(products, { query, category }) : []),
    [products, query, category]
  );

  const hasFilters = hasCatalogFilters(filters);
  const countLabel =
    filteredProducts.length === 1 ? '1 producto' : `${filteredProducts.length} productos`;

  return (
    <section id='products' aria-labelledby='products-title' className='min-w-0 flex-1'>
      <div className='flex items-baseline justify-between gap-2'>
        <h2 id='products-title' className='font-display text-2xl font-semibold text-foreground'>
          Productos
        </h2>
        {status === 'success' ? (
          <p role='status' aria-live='polite' className='text-sm text-muted'>
            {countLabel}
          </p>
        ) : null}
      </div>

      {status === 'idle' || status === 'loading' ? (
        <>
          <p role='status' className='sr-only'>
            Cargando productos…
          </p>
          <ul
            aria-hidden='true'
            className='mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3'
          >
            {SKELETON_ITEMS.map((item) => (
              <li
                key={item}
                className='flex h-full flex-col overflow-hidden rounded-card border border-border bg-surface shadow-card'
              >
                <div className='aspect-square animate-pulse bg-surface-muted' />
                <div className='flex flex-col gap-3 p-5'>
                  <div className='h-4 w-4/5 animate-pulse rounded-full bg-surface-muted' />
                  <div className='h-4 w-1/2 animate-pulse rounded-full bg-surface-muted' />
                  <div className='h-11 w-full animate-pulse rounded-full bg-surface-muted' />
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {status === 'error' ? (
        <div className='mt-5 rounded-card border border-border bg-surface p-6 shadow-card'>
          <p role='alert' className='text-sm text-danger'>
            {error.message}
          </p>
          <Button variant='secondary' className='mt-4' onClick={retry}>
            Reintentar
          </Button>
        </div>
      ) : null}

      {status === 'success' && filteredProducts.length === 0 ? (
        <div className='mt-5 rounded-card border border-border bg-surface p-8 text-center shadow-card'>
          <h3 className='font-display text-lg font-semibold text-foreground'>
            No encontramos productos
          </h3>
          <p className='mt-2 text-sm text-muted'>
            {hasFilters
              ? 'Prueba con otra búsqueda o limpia los filtros para ver todo el catálogo.'
              : 'No hay productos disponibles por el momento.'}
          </p>
          {hasFilters ? (
            <Button variant='secondary' className='mt-4' onClick={clearFilters}>
              Limpiar filtros
            </Button>
          ) : null}
        </div>
      ) : null}

      {status === 'success' && filteredProducts.length > 0 ? (
        <ul className='mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3'>
          {filteredProducts.map((product) => (
            <li key={product.id}>
              <ProductCard product={product} />
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
};

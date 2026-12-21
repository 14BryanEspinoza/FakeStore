import { useEffect, useState } from 'react';
import { LuStar } from 'react-icons/lu';
import { Button } from '../components';
import { fetchProducts, type Product } from '../services/api';

export const Products = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const data = await fetchProducts();

        if (active) setProducts(data);
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : 'Error al cargar los productos');
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <section id='products' aria-labelledby='products-title' className='min-w-0 flex-1'>
        <h2 id='products-title' className='font-display text-2xl font-semibold text-foreground'>
          Productos
        </h2>
        <p role='status' className='mt-4 text-sm text-muted'>
          Cargando productos…
        </p>
      </section>
    );
  }

  if (error) {
    return (
      <section id='products' aria-labelledby='products-title' className='min-w-0 flex-1'>
        <h2 id='products-title' className='font-display text-2xl font-semibold text-foreground'>
          Productos
        </h2>
        <p role='alert' className='mt-4 text-sm text-danger'>
          {error}
        </p>
      </section>
    );
  }

  const resultLabel = products.length === 1 ? '1 producto' : `${products.length} productos`;

  return (
    <section id='products' aria-labelledby='products-title' className='min-w-0 flex-1'>
      <div className='flex items-baseline justify-between gap-2'>
        <h2 id='products-title' className='font-display text-2xl font-semibold text-foreground'>
          Productos
        </h2>
        <p className='text-sm text-muted'>{resultLabel}</p>
      </div>
      <ul className='mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3'>
        {products.map((product) => (
          <li
            key={product.id}
            className='flex flex-col overflow-hidden rounded-card border border-border bg-surface shadow-card'
          >
            <div className='relative flex aspect-square items-center justify-center bg-white p-6'>
              <img
                src={product.image}
                alt={product.title}
                loading='lazy'
                decoding='async'
                width={400}
                height={400}
                className='h-full w-full object-contain'
              />
              <span className='absolute top-3 right-3 max-w-[70%] truncate rounded-full bg-background/90 px-3 py-1 text-xs font-medium text-foreground'>
                {product.category}
              </span>
            </div>
            <div className='flex flex-1 flex-col gap-3 p-5'>
              <h3 className='line-clamp-2 text-sm font-semibold text-foreground'>
                {product.title}
              </h3>
              <div className='flex items-center justify-between gap-2 text-sm'>
                <p className='flex items-center gap-1 text-muted'>
                  <LuStar aria-hidden='true' className='size-4 fill-current text-amber-500' />
                  <span className='font-medium text-foreground'>
                    {product.rating.rate.toFixed(1)}
                  </span>
                  <span>({product.rating.count})</span>
                  <span className='sr-only'>de 5 estrellas</span>
                </p>
                <p className='font-display text-lg font-bold text-foreground'>
                  ${product.price.toFixed(2)}
                </p>
              </div>
              <div className='mt-auto flex flex-wrap gap-2 pt-1'>
                <Button className='flex-1' onClick={() => {}}>
                  Agregar al carrito
                </Button>
                <Button variant='secondary' className='flex-1' onClick={() => {}}>
                  Comprar ahora
                </Button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
};

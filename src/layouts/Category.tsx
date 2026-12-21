import { useEffect, useState } from 'react';
import { Button } from '../components';
import { fetchProducts, type Product } from '../services/api';

export const Category = () => {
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
      <aside aria-label='Categorías' className='lg:w-56 lg:shrink-0'>
        <h2 className='font-display text-lg font-semibold text-foreground'>Categorías</h2>
        <p role='status' className='mt-3 text-sm text-muted'>
          Cargando categorías…
        </p>
      </aside>
    );
  }

  if (error) {
    return (
      <aside aria-label='Categorías' className='lg:w-56 lg:shrink-0'>
        <h2 className='font-display text-lg font-semibold text-foreground'>Categorías</h2>
        <p role='alert' className='mt-3 text-sm text-danger'>
          {error}
        </p>
      </aside>
    );
  }

  const categories = Array.from(new Set(products.map((product) => product.category)));

  return (
    <aside aria-labelledby='categories-title' className='lg:w-56 lg:shrink-0'>
      <h2 id='categories-title' className='font-display text-lg font-semibold text-foreground'>
        Categorías
      </h2>
      <div className='mt-3 flex flex-wrap gap-2 lg:flex-col lg:items-stretch'>
        {categories.map((category) => (
          <Button
            key={category}
            variant='secondary'
            className='justify-start capitalize'
            onClick={() => {}}
          >
            {category}
          </Button>
        ))}
      </div>
    </aside>
  );
};

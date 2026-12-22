import { Button } from '../components';
import { useCategories } from '../hooks';
import { useCatalogFilters } from '../hooks/useCatalogFilters';
import { formatCategory } from '../lib/formatters';

export const Category = () => {
  const { status, data: categories, error, retry } = useCategories();
  const { category, setCategory } = useCatalogFilters();

  if (status === 'idle' || status === 'loading') {
    return (
      <aside aria-label='Categorías' className='lg:w-56 lg:shrink-0'>
        <h2 className='font-display text-lg font-semibold text-foreground'>Categorías</h2>
        <p role='status' className='sr-only'>
          Cargando categorías…
        </p>
        <div aria-hidden='true' className='mt-3 flex flex-wrap gap-2 lg:flex-col'>
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className='h-11 w-28 animate-pulse rounded-full bg-surface-muted' />
          ))}
        </div>
      </aside>
    );
  }

  if (status === 'error') {
    return (
      <aside aria-label='Categorías' className='lg:w-56 lg:shrink-0'>
        <h2 className='font-display text-lg font-semibold text-foreground'>Categorías</h2>
        <div className='mt-3'>
          <p role='alert' className='text-sm text-danger'>
            {error.message}
          </p>
          <Button variant='secondary' className='mt-3' onClick={retry}>
            Reintentar
          </Button>
        </div>
      </aside>
    );
  }

  return (
    <aside aria-label='Categorías' className='lg:w-56 lg:shrink-0'>
      <h2 className='font-display text-lg font-semibold text-foreground'>Categorías</h2>
      <div className='mt-3 flex flex-wrap gap-2 lg:flex-col lg:items-stretch'>
        <Button
          variant={category === null ? 'primary' : 'secondary'}
          className='justify-start'
          aria-pressed={category === null}
          onClick={() => setCategory(null)}
        >
          Todas
        </Button>
        {categories.map((item) => {
          const isActive = category === item;
          return (
            <Button
              key={item}
              variant={isActive ? 'primary' : 'secondary'}
              className='justify-start'
              aria-pressed={isActive}
              onClick={() => setCategory(isActive ? null : item)}
            >
              {formatCategory(item)}
            </Button>
          );
        })}
      </div>
    </aside>
  );
};

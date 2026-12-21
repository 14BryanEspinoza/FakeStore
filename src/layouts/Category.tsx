import { Button } from '../components';
import { useCategories } from '../hooks';
import { formatCategory } from '../lib/formatters';

export const Category = () => {
  const { status, data: categories, error } = useCategories();

  if (status === 'idle' || status === 'loading') {
    return (
      <aside aria-label='Categorías' className='lg:w-56 lg:shrink-0'>
        <h2 className='font-display text-lg font-semibold text-foreground'>Categorías</h2>
        <p role='status' className='mt-3 text-sm text-muted'>
          Cargando categorías…
        </p>
      </aside>
    );
  }

  if (status === 'error') {
    return (
      <aside aria-label='Categorías' className='lg:w-56 lg:shrink-0'>
        <h2 className='font-display text-lg font-semibold text-foreground'>Categorías</h2>
        <p role='alert' className='mt-3 text-sm text-danger'>
          {error.message}
        </p>
      </aside>
    );
  }

  return (
    <aside aria-labelledby='categories-title' className='lg:w-56 lg:shrink-0'>
      <h2 id='categories-title' className='font-display text-lg font-semibold text-foreground'>
        Categorías
      </h2>
      <div className='mt-3 flex flex-wrap gap-2 lg:flex-col lg:items-stretch'>
        {categories.map((category) => (
          <Button key={category} variant='secondary' className='justify-start' onClick={() => {}}>
            {formatCategory(category)}
          </Button>
        ))}
      </div>
    </aside>
  );
};

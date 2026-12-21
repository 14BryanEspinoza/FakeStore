import { Button } from '../components';

export const Search = () => {
  return (
    <section
      id='search'
      aria-labelledby='search-title'
      className='relative z-10 mx-auto -mt-10 w-full max-w-4xl px-4 sm:px-6'
    >
      <div className='rounded-card border border-border bg-surface p-5 shadow-card sm:p-6'>
        <div className='flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between'>
          <div>
            <h2 id='search-title' className='font-display text-xl font-semibold text-foreground'>
              Encuentra lo que necesitas
            </h2>
            <p className='mt-1 text-sm text-muted'>
              Busca por nombre o categoría dentro del catálogo.
            </p>
          </div>
          <form
            role='search'
            aria-label='Buscar productos'
            className='flex w-full flex-col gap-2 sm:flex-row lg:max-w-md'
            onSubmit={(event) => event.preventDefault()}
          >
            <label htmlFor='product-search' className='sr-only'>
              Buscar productos
            </label>
            <input
              id='product-search'
              name='q'
              type='search'
              placeholder='¿Qué estás buscando?'
              className='min-h-11 w-full rounded-full border border-border-strong bg-surface px-4 py-2 text-sm text-foreground placeholder:text-muted'
            />
            <Button type='submit' className='shrink-0'>
              Buscar
            </Button>
          </form>
        </div>
      </div>
    </section>
  );
};

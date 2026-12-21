import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { LuX } from 'react-icons/lu';
import { Button } from '../components';
import { useCatalogFilters } from '../hooks/useCatalogFilters';
import { debounce } from '../lib/debounce';

interface SearchProps {
  overlap?: boolean;
}

export const Search = ({ overlap = false }: SearchProps) => {
  const { query, setQuery } = useCatalogFilters();
  const [value, setValue] = useState(query);
  const setQueryRef = useRef(setQuery);

  useEffect(() => {
    setQueryRef.current = setQuery;
  }, [setQuery]);

  useEffect(() => {
    setValue(query);
  }, [query]);

  const debouncedSetQuery = useMemo(
    () => debounce((next: string) => setQueryRef.current(next), 300),
    []
  );

  useEffect(() => () => debouncedSetQuery.cancel(), [debouncedSetQuery]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    debouncedSetQuery.cancel();
    const next = value.trim();
    setValue(next);
    setQuery(next);
  };

  const handleClear = () => {
    debouncedSetQuery.cancel();
    setValue('');
    setQuery('');
  };

  return (
    <section
      id='search'
      aria-labelledby='search-title'
      className={[
        'relative z-10 mx-auto w-full max-w-4xl px-4 sm:px-6',
        overlap ? '-mt-10' : 'mt-6',
      ].join(' ')}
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
            onSubmit={handleSubmit}
          >
            <div className='relative w-full'>
              <label htmlFor='product-search' className='sr-only'>
                Buscar productos
              </label>
              <input
                id='product-search'
                name='q'
                type='search'
                value={value}
                autoComplete='off'
                placeholder='¿Qué estás buscando?'
                onChange={(event) => {
                  const next = event.target.value;
                  setValue(next);
                  debouncedSetQuery(next);
                }}
                className='min-h-11 w-full rounded-full border border-border-strong bg-surface px-4 py-2 pr-12 text-sm text-foreground placeholder:text-muted'
              />
              {value !== '' ? (
                <button
                  type='button'
                  aria-label='Limpiar búsqueda'
                  onClick={handleClear}
                  className='absolute inset-y-0 right-0 my-auto inline-flex size-11 cursor-pointer items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-muted hover:text-foreground active:bg-surface-muted'
                >
                  <LuX aria-hidden='true' className='size-4' />
                </button>
              ) : null}
            </div>
            <Button type='submit' className='shrink-0'>
              Buscar
            </Button>
          </form>
        </div>
      </div>
    </section>
  );
};

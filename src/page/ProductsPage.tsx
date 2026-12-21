import { Catalog, Search } from '../layouts';

export default function ProductsPage() {
  return (
    <>
      <section className='mx-auto w-full max-w-6xl px-4 pt-10 sm:px-6'>
        <h1 className='font-display text-3xl font-bold text-foreground'>Productos</h1>
        <p className='mt-2 max-w-prose text-muted'>
          Explora el catálogo completo, busca por nombre o filtra por categoría.
        </p>
      </section>
      <Search />
      <Catalog />
    </>
  );
}

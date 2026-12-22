import { Category } from './Category';
import { Products } from './Products';

export const Catalog = () => {
  return (
    <section
      aria-label='Catálogo de productos'
      className='mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-12 sm:px-6 lg:flex-row lg:items-start'
    >
      <Category />
      <Products />
    </section>
  );
};

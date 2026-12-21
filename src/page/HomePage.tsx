import { Category, Header, Products, Search } from '../layouts';

export default function HomePage() {
  return (
    <>
      <Header />
      <Search />
      <section className='mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-12 sm:px-6 lg:flex-row lg:items-start'>
        <Category />
        <Products />
      </section>
    </>
  );
}

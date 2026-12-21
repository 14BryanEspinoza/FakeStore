import { Header, Navbar, Search, Category, Products } from '../layouts';

export default function HomePage() {
  return (
    <>
      {/* Navbar */}
      <Navbar />
      {/* Header */}
      <Header />
      {/* Search */}
      <Search />
      {/* Products */}
      <div className='mx-auto flex w-4/5 justify-center'>
        {/* Category */}
        <Category />
        {/* Products */}
        <Products />
      </div>
    </>
  );
}

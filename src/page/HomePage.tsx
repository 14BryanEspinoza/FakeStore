import { Header, Navbar, Search, Category, Products } from "../layouts";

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
      <div className="flex justify-center w-4/5 mx-auto">
        {/* Category */}
        <Category />
        {/* Products */}
        <Products />
      </div>
    </>
  )
}
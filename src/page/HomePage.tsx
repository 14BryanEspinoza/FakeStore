import { Header, Navbar, Search, Category } from "../layouts";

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
      <div className="w-/">
        {/* Category */}
        <Category />
        {/* Products */}
      </div>
    </>
  )
}
import { Catalog, Header, Search } from '../layouts';

export default function HomePage() {
  return (
    <>
      <Header />
      <Search overlap />
      <Catalog />
    </>
  );
}

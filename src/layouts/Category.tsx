// Import For React
import { useEffect, useState } from 'react';
// Import For Services
import { fetchProducts, type Product } from '../services/api';
// Import For Components
import { Button } from '../components';

// Layout Category
export const Category = () => {
  // States
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Effect
  useEffect(() => {
    // Active
    let active = true;

    // Fetch
    (async () => {
      try {
        const data = await fetchProducts();

        if (active) setProducts(data);
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : 'Error al cargar los productos');
      } finally {
        if (active) setLoading(false);
      }
    })();

    // Return
    return () => {
      active = false;
    };
  }, []);

  // Loading
  if (loading) return <p>Loading...</p>;
  // Error
  if (error) return <p>Error: {error}</p>;

  // Categories
  const categories = products
    .map((p) => p.category)
    .filter((value, index, self) => self.indexOf(value) === index);

  return (
    <div className='mx-auto w-1/5'>
      <h2 className='mb-2 text-lg font-bold'>Category</h2>
      {categories.map((category) => (
        <Button
          onClick={() => {}}
          hover
          type='Link'
          key={category}
          value={category}
          className='-flex-col ml-4 flex'
        >
          {category}
        </Button>
      ))}
    </div>
  );
};

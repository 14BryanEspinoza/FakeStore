// Import For React
import { useEffect, useState } from "react";
// Import For Services
import { fetchProducts, type Product } from "../services/api";
import { Button } from "../components";

// Layout Products
export const Products = () => {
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
      } catch (e: any) {
        if (active) setError(e?.message ?? 'Error al cargar los productos');
      } finally {
        if (active) setLoading(false);
      }
    })()

    // Return
    return () => {
      active = false
    }
  }, [])

  // Loading
  if (loading) return <p>Loading...</p>
  // Error
  if (error) return <p>Error: {error}</p>

  return (
    <div className="w-full grid grid-cols-3 gap-4 p-4">
      {products.map((product) => (
        <div key={product.id} className="flex flex-col justify-between mb-4">
          <div className="relative p-8 rounded bg-[#EDEDED]">
            <img
              src={product.image}
              alt={product.title}
              className="size-46"
            />
            <p className="absolute top-2 right-2 py-1 px-2 rounded-full text-xs bg-white">{product.category}</p>
          </div>
          <h3 className="mt-2 font-bold text-sm">{product.title}</h3>
          <div className="flex justify-between p-4 text-xs">
            <p>⭐{product.rating.rate} [{product.rating.count} reviews]</p>
            <p className="font-bold">$ {product.price}</p>
          </div>
          <div className="text-sm">
            <Button
              onClick={() => { }}
              children="Add to Cart"
              className="px-3 py-1 rounded-2xl border border-gray-300 bg-gray-100" hover />
            <Button
              onClick={() => { }}
              children="Buy Now"
              className="px-3 py-1 ml-4 rounded-2xl border border-gray-300 bg-gray-100" hover />
          </div>
        </div>
      ))}
    </div>
  )
}
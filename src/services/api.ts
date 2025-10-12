// API
const API = "https://fakestoreapi.com/products";

// Interface Product
export interface Product {
  id: number;
  title: string;
  price: number;
  description: string;
  category: string;
  image: string;
  rating: {
    rate: number;
    count: number;
  };
}

// Fetch
export async function fetchProducts(): Promise<Product[]> {
  // Fetch
  const res = await fetch(API);

  // Error
  if (!res.ok) {
    throw new Error("Network response was not ok");
  }

  // Return
  return await res.json();
}


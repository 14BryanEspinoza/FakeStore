import * as z from 'zod';

export const categorySchema = z.string().trim().min(1);
export type Category = z.infer<typeof categorySchema>;

export const ratingSchema = z.object({
  rate: z.number().min(0).max(5),
  count: z.number().int().nonnegative(),
});

export const productSchema = z.object({
  id: z.number().int().positive(),
  title: z.string().trim().min(1),
  price: z.number().nonnegative(),
  description: z.string(),
  category: categorySchema,
  image: z.url(),
  rating: ratingSchema,
});
export type Product = z.infer<typeof productSchema>;

export const productsSchema = z.array(productSchema);
export const categoriesSchema = z.array(categorySchema);

export const cartItemSchema = z.object({
  product: productSchema,
  quantity: z.number().int().min(1),
});
export type CartItem = z.infer<typeof cartItemSchema>;

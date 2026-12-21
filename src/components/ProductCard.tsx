import { LuStar } from 'react-icons/lu';
import { Link } from 'react-router-dom';
import { useCart } from '../hooks';
import { formatCategory, formatPrice, formatRating } from '../lib/formatters';
import type { Product } from '../lib/schemas';
import { Button } from './Button';
import { buttonClasses } from './buttonStyles';

interface ProductCardProps {
  product: Product;
}

export const ProductCard = ({ product }: ProductCardProps) => {
  const { addItem, buyNow } = useCart();

  return (
    <article className='flex h-full flex-col overflow-hidden rounded-card border border-border bg-surface shadow-card'>
      <div className='relative flex aspect-square items-center justify-center bg-white p-6'>
        <img
          src={product.image}
          alt={product.title}
          lang='en'
          loading='lazy'
          decoding='async'
          width={400}
          height={400}
          className='aspect-square h-full w-full object-contain'
        />
        <span className='absolute top-3 right-3 max-w-[70%] truncate rounded-full bg-background px-3 py-1 text-xs font-medium text-foreground'>
          {formatCategory(product.category)}
        </span>
      </div>
      <div className='flex flex-1 flex-col gap-3 p-5'>
        <h3 className='text-sm font-semibold text-foreground' lang='en'>
          <Link
            to={`/products/${product.id}`}
            className='flex min-h-11 items-center rounded-sm transition-colors hover:text-accent-text'
          >
            <span className='line-clamp-2'>{product.title}</span>
          </Link>
        </h3>
        <div className='flex items-center justify-between gap-2 text-sm'>
          <p className='flex items-center gap-1 text-muted'>
            <LuStar aria-hidden='true' className='size-4 fill-current text-amber-500' />
            <span className='font-medium text-foreground'>{formatRating(product.rating.rate)}</span>
            <span>({product.rating.count})</span>
            <span className='sr-only'> de 5 estrellas</span>
          </p>
          <p className='font-display text-lg font-bold text-foreground'>
            {formatPrice(product.price)}
          </p>
        </div>
        <div className='mt-auto flex flex-col gap-2 pt-1'>
          <Button
            aria-label={`Agregar al carrito: ${product.title}`}
            onClick={() => addItem(product)}
          >
            Agregar al carrito
          </Button>
          <div className='flex flex-wrap gap-2'>
            <Button
              variant='secondary'
              className='flex-1'
              aria-label={`Comprar ahora: ${product.title}`}
              onClick={() => buyNow(product)}
            >
              Comprar ahora
            </Button>
            <Link
              to={`/products/${product.id}`}
              aria-label={`Ver detalle de ${product.title}`}
              className={buttonClasses('secondary', 'flex-1')}
            >
              Ver detalle
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
};

import { useState, type ReactElement } from 'react';
import { Link } from 'react-router-dom';

import { useCart } from '../context/CartContext';
import { formatCurrency, getProductId, getProductImage } from '../lib/format';
import type { Product } from '../lib/types';
import { tilt } from '../lib/tilt';
import { CompareToggle } from './Compare';
import { StarRating, StockBadge } from './ui';

export function ProductCard({ product }: { product: Product }): ReactElement {
  const { addItem } = useCart();
  const [adding, setAdding] = useState(false);
  const productId = getProductId(product);
  const soldOut = (product.inventory ?? 0) <= 0;

  const handleAdd = async (): Promise<void> => {
    setAdding(true);
    await addItem(productId, 1);
    setAdding(false);
  };

  return (
    <article className="card tilt group relative flex flex-col overflow-hidden hover:shadow-raised" {...tilt}>
      <div className="aspect-[4/3] overflow-hidden bg-sunken">
        <img
          src={getProductImage(product)}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="chip">{product.category}</span>
          <StockBadge inventory={product.inventory} />
        </div>

        <h3 className="mt-3 text-base leading-snug">
          <Link to={`/product/${productId}`} className="after:absolute after:inset-0 hover:underline">
            {product.name}
          </Link>
        </h3>
        <p className="mt-1 line-clamp-2 text-sm text-muted">{product.description}</p>

        <div className="mt-3">
          <StarRating rating={product.rating} count={product.reviewCount} />
        </div>

        <CompareToggle product={product} />

        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <p className="text-xl font-semibold tracking-tight">{formatCurrency(product.price)}</p>
          <button
            type="button"
            onClick={() => void handleAdd()}
            disabled={!productId || adding || soldOut}
            aria-label={`Add ${product.name} to cart`}
            className="btn-primary btn-sm relative z-10"
          >
            {soldOut ? 'Sold out' : adding ? 'Adding…' : 'Add to cart'}
          </button>
        </div>
      </div>
    </article>
  );
}

export function ProductCardSkeleton(): ReactElement {
  return (
    <div className="card overflow-hidden" aria-hidden="true">
      <div className="skeleton aspect-[4/3] rounded-none" />
      <div className="space-y-3 p-4">
        <div className="skeleton h-5 w-24" />
        <div className="skeleton h-5 w-3/4" />
        <div className="skeleton h-10 w-full" />
        <div className="skeleton h-8 w-1/2" />
      </div>
    </div>
  );
}

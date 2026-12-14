import { useCallback, useEffect, useState, type FormEvent, type ReactElement } from 'react';
import { Link, useParams } from 'react-router-dom';

import { ProductCard } from '../components/ProductCard';
import { ErrorState, QuantityStepper, Skeleton, StarRating, StockBadge } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import api, { getErrorMessage } from '../lib/api';
import { FALLBACK_IMAGE, formatCurrency, formatDate, getProductId } from '../lib/format';
import type { Product, Review } from '../lib/types';
import { usePageTitle } from '../lib/usePageTitle';

function ReviewForm({ productId, onSubmitted }: { productId: string; onSubmitted: () => void }): ReactElement {
  const { notify } = useToast();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();

    if (rating === 0) {
      setError('Choose a star rating before you submit.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await api.post('/marketplace/reviews', { productId, rating, comment: comment.trim() });
      setRating(0);
      setComment('');
      notify('Thanks, your review is published.');
      onSubmitted();
    } catch (submitError) {
      setError(getErrorMessage(submitError, 'Your review could not be saved. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="card space-y-4 p-5">
      <h3 className="text-lg">Write a review</h3>

      <fieldset>
        <legend className="field-label">Your rating</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              aria-label={`${star} ${star === 1 ? 'star' : 'stars'}`}
              aria-pressed={rating === star}
              className={`rounded p-1 ${rating >= star ? 'text-warn' : 'text-line hover:text-muted'}`}
            >
              <svg viewBox="0 0 24 24" className="h-7 w-7" fill="currentColor" aria-hidden="true">
                <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9 6.8 19.7l1-5.9L3.5 9.7l5.9-.8z" />
              </svg>
            </button>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="review-comment" className="field-label">Your review</label>
        <textarea
          id="review-comment"
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          required
          minLength={10}
          rows={4}
          placeholder="What did your team use it for, and how did it work out?"
          className="input"
        />
      </div>

      {error && <p role="alert" className="text-sm text-danger">{error}</p>}

      <button type="submit" disabled={submitting} className="btn-primary">{submitting ? 'Publishing…' : 'Publish review'}</button>
    </form>
  );
}

export function ProductDetailPage(): ReactElement {
  const { productId } = useParams();
  const { user } = useAuth();
  const { addItem } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [related, setRelated] = useState<Product[]>([]);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  usePageTitle(product?.name ?? 'Product');

  const loadReviews = useCallback(async (): Promise<void> => {
    if (!productId) {
      return;
    }
    try {
      const { data } = await api.get(`/marketplace/reviews/${productId}`);
      setReviews(Array.isArray(data?.reviews) ? data.reviews : []);
    } catch {
      setReviews([]);
    }
  }, [productId]);

  const loadProduct = useCallback(async (): Promise<void> => {
    if (!productId) {
      setError('This product link is incomplete.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get(`/marketplace/products/${productId}`);
      const loaded: Product | null = data?.product ?? null;
      setProduct(loaded);
      setSelectedImage(null);
      setQuantity(1);

      if (loaded) {
        void loadReviews();
        api
          .get('/marketplace/products', { params: { category: loaded.category } })
          .then((response) => {
            const list: Product[] = Array.isArray(response.data?.products) ? response.data.products : [];
            setRelated(list.filter((item) => getProductId(item) !== productId).slice(0, 3));
          })
          .catch(() => setRelated([]));
      }
    } catch {
      setError('We couldn’t find that product. It may have been removed by the supplier.');
    } finally {
      setLoading(false);
    }
  }, [productId, loadReviews]);

  useEffect(() => {
    void loadProduct();
  }, [loadProduct]);

  const refreshAfterReview = (): void => {
    void loadReviews();
    api
      .get(`/marketplace/products/${productId}`)
      .then(({ data }) => data?.product && setProduct(data.product as Product))
      .catch(() => undefined);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8" aria-busy="true" aria-label="Loading product">
        <Skeleton className="mb-6 h-5 w-64" />
        <div className="grid gap-8 lg:grid-cols-2">
          <Skeleton className="aspect-[4/3] w-full" />
          <div className="space-y-4"><Skeleton className="h-8 w-3/4" /><Skeleton className="h-24 w-full" /><Skeleton className="h-12 w-1/2" /></div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <ErrorState message={error ?? 'Product not found.'} />
        <div className="mt-4 text-center"><Link to="/marketplace" className="btn-secondary">Back to marketplace</Link></div>
      </div>
    );
  }

  const gallery = (product.images ?? []).filter((image): image is string => Boolean(image));
  const images = gallery.length > 0 ? gallery : [product.imageUrl ?? FALLBACK_IMAGE];
  const currentImage = selectedImage ?? images[0];
  const inventory = product.inventory ?? 0;
  const soldOut = inventory <= 0;

  const handleAdd = async (): Promise<void> => {
    setAdding(true);
    await addItem(getProductId(product), quantity);
    setAdding(false);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-sm text-muted">
        <Link to="/marketplace" className="hover:text-ink hover:underline">Marketplace</Link>
        <span aria-hidden="true">/</span>
        <Link to={`/marketplace?cat=${encodeURIComponent(product.category)}`} className="hover:text-ink hover:underline">{product.category}</Link>
        <span aria-hidden="true">/</span>
        <span className="text-ink" aria-current="page">{product.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <div className="overflow-hidden rounded-2xl border border-line bg-sunken">
            <img src={currentImage} alt={product.name} className="aspect-[4/3] w-full object-cover" />
          </div>
          {images.length > 1 && (
            <ul className="mt-3 grid grid-cols-4 gap-3">
              {images.map((image, index) => (
                <li key={`${image}-${index}`}>
                  <button
                    type="button"
                    onClick={() => setSelectedImage(image)}
                    aria-label={`Show image ${index + 1} of ${images.length}`}
                    aria-pressed={currentImage === image}
                    className={`block w-full overflow-hidden rounded-lg border-2 ${currentImage === image ? 'border-accent' : 'border-transparent hover:border-line'}`}
                  >
                    <img src={image} alt="" className="aspect-[4/3] w-full object-cover" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <span className="chip">{product.category}</span>
          <h1 className="mt-3 text-3xl">{product.name}</h1>
          <div className="mt-2 flex items-center gap-3">
            <StarRating rating={product.rating} count={product.reviewCount} />
            <a href="#reviews" className="text-sm text-accent hover:underline">Read reviews</a>
          </div>

          <p className="mt-5 text-3xl font-semibold tracking-tight">{formatCurrency(product.price)}</p>
          <div className="mt-2"><StockBadge inventory={product.inventory} /></div>

          <p className="mt-5 leading-relaxed text-muted">{product.description}</p>

          <div className="card mt-6 space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm font-medium">Quantity</span>
              <QuantityStepper value={quantity} max={Math.max(inventory, 1)} onChange={setQuantity} disabled={soldOut} />
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted">Line total</span>
              <span className="text-lg font-semibold">{formatCurrency(product.price * quantity)}</span>
            </div>
            <button type="button" onClick={() => void handleAdd()} disabled={adding || soldOut} className="btn-primary w-full">
              {soldOut ? 'Out of stock' : adding ? 'Adding…' : 'Add to cart'}
            </button>
            {!user && <p className="text-center text-xs text-muted">You’ll be asked to sign in when you add an item.</p>}
          </div>

          <dl className="mt-6 divide-y divide-line rounded-2xl border border-line text-sm">
            <div className="flex justify-between gap-4 px-4 py-3"><dt className="text-muted">Category</dt><dd>{product.category}</dd></div>
            <div className="flex justify-between gap-4 px-4 py-3"><dt className="text-muted">Availability</dt><dd>{soldOut ? 'Out of stock' : `${inventory} units`}</dd></div>
            {product.createdAt && <div className="flex justify-between gap-4 px-4 py-3"><dt className="text-muted">Listed</dt><dd>{formatDate(product.createdAt)}</dd></div>}
            {product.tags && product.tags.length > 0 && (
              <div className="flex justify-between gap-4 px-4 py-3">
                <dt className="text-muted">Tags</dt>
                <dd className="flex flex-wrap justify-end gap-1.5">
                  {product.tags.map((tag) => (
                    <Link key={tag} to={`/marketplace?q=${encodeURIComponent(tag)}`} className="chip hover:border-muted hover:text-ink">{tag}</Link>
                  ))}
                </dd>
              </div>
            )}
          </dl>
        </div>
      </div>

      <section id="reviews" className="mt-14 scroll-mt-24">
        <h2 className="mb-4 text-2xl">Reviews</h2>
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-3">
            {reviews.length === 0 ? (
              <div className="card p-6 text-sm text-muted">No written reviews yet. Be the first to share how this worked for your team.</div>
            ) : (
              reviews.map((review, index) => (
                <article key={review._id ?? index} className="card p-5">
                  <div className="flex items-center justify-between gap-3">
                    <StarRating rating={review.rating} />
                    <time className="text-xs text-muted" dateTime={review.createdAt}>{formatDate(review.createdAt)}</time>
                  </div>
                  <p className="mt-3 leading-relaxed">{review.comment}</p>
                </article>
              ))
            )}
          </div>

          {user ? (
            <ReviewForm productId={getProductId(product)} onSubmitted={refreshAfterReview} />
          ) : (
            <div className="card flex flex-col items-start gap-3 p-5">
              <h3 className="text-lg">Used this product?</h3>
              <p className="text-sm text-muted">Sign in to rate it and help other buyers decide.</p>
              <Link to="/login" state={{ from: `/product/${productId}` }} className="btn-secondary">Sign in to review</Link>
            </div>
          )}
        </div>
      </section>

      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-4 text-2xl">More in {product.category}</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => <ProductCard key={getProductId(item)} product={item} />)}
          </div>
        </section>
      )}
    </div>
  );
}

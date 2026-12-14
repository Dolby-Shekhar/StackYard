import type { Product } from './types';

const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

export const formatCurrency = (value: number | undefined | null): string => currency.format(Number(value ?? 0));

export const formatDate = (value?: string): string => {
  if (!value) {
    return '';
  }

  return new Date(value).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' });
};

export const shortId = (id?: string): string => (id ? id.slice(-6).toUpperCase() : 'PENDING');

export const getProductId = (product: Pick<Product, '_id' | 'id'>): string => product._id ?? product.id ?? '';

export const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=1200&q=80';

export const getProductImage = (product: Pick<Product, 'imageUrl' | 'images'>): string =>
  product.imageUrl ?? product.images?.find(Boolean) ?? FALLBACK_IMAGE;

/** Mirrors the backend checkout maths so the cart can show an accurate estimate. */
export const TAX_RATE = 0.1;
export const FLAT_SHIPPING = 99;

export const estimateTotals = (subtotal: number): { tax: number; shipping: number; total: number } => {
  const tax = subtotal * TAX_RATE;
  const shipping = subtotal > 0 ? FLAT_SHIPPING : 0;
  return { tax, shipping, total: subtotal + tax + shipping };
};

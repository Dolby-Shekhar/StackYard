import { useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { useSearchParams } from 'react-router-dom';

import { Icon } from '../components/Icon';
import { ProductCard, ProductCardSkeleton } from '../components/ProductCard';
import { EmptyState, ErrorState } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import { formatCurrency, getProductId } from '../lib/format';
import type { Product, Recommendation } from '../lib/types';
import { PRODUCT_CATEGORIES } from '../lib/types';
import { useDialog } from '../lib/useDialog';
import { usePageTitle } from '../lib/usePageTitle';

const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'rating', label: 'Top rated' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'newest', label: 'Newest' },
] as const;

interface FilterState {
  q: string;
  categories: string[];
  min: number | null;
  max: number | null;
  inStock: boolean;
  sort: string;
}

const parsePrice = (value: string | null): number | null => {
  if (value === null || value === '') {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
};

interface FilterPanelProps {
  filters: FilterState;
  counts: Record<string, number>;
  onToggleCategory: (category: string) => void;
  onPrice: (key: 'min' | 'max', value: string) => void;
  onStock: (value: boolean) => void;
  onClear: () => void;
  hasActiveFilters: boolean;
}

function FilterPanel({ filters, counts, onToggleCategory, onPrice, onStock, onClear, hasActiveFilters }: FilterPanelProps): ReactElement {
  return (
    <div className="space-y-6">
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Category</legend>
        <div className="space-y-1">
          {Object.keys(counts).map((category) => (
            <label key={category} className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-sunken">
              <input
                type="checkbox"
                checked={filters.categories.includes(category)}
                onChange={() => onToggleCategory(category)}
                className="h-4 w-4 accent-[rgb(var(--accent))]"
              />
              <span className="flex-1">{category}</span>
              <span className="text-xs text-muted">{counts[category]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Price (₹)</legend>
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <label htmlFor="price-min" className="sr-only">Minimum price</label>
            <input id="price-min" type="number" min="0" inputMode="numeric" placeholder="Min" value={filters.min ?? ''} onChange={(event) => onPrice('min', event.target.value)} className="input" />
          </div>
          <span className="text-muted" aria-hidden="true">–</span>
          <div className="flex-1">
            <label htmlFor="price-max" className="sr-only">Maximum price</label>
            <input id="price-max" type="number" min="0" inputMode="numeric" placeholder="Max" value={filters.max ?? ''} onChange={(event) => onPrice('max', event.target.value)} className="input" />
          </div>
        </div>
      </fieldset>

      <label className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-sunken">
        <input type="checkbox" checked={filters.inStock} onChange={(event) => onStock(event.target.checked)} className="h-4 w-4 accent-[rgb(var(--accent))]" />
        <span>In stock only</span>
      </label>

      {hasActiveFilters && (
        <button type="button" onClick={onClear} className="btn-secondary w-full">Clear all filters</button>
      )}
    </div>
  );
}

export function MarketplacePage(): ReactElement {
  usePageTitle('Marketplace');
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  useDialog(sheetOpen, () => setSheetOpen(false), sheetRef);

  const filters: FilterState = {
    q: searchParams.get('q') ?? '',
    categories: searchParams.getAll('cat'),
    min: parsePrice(searchParams.get('min')),
    max: parsePrice(searchParams.get('max')),
    inStock: searchParams.get('stock') === '1',
    sort: searchParams.get('sort') ?? 'featured',
  };

  const loadProducts = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get('/marketplace/products');
      setProducts(Array.isArray(data?.products) ? data.products : []);
    } catch {
      setError('We couldn’t load the catalog. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    if (!user) {
      setRecommendations([]);
      return;
    }

    api
      .get('/marketplace/recommendations')
      .then(({ data }) => setRecommendations(Array.isArray(data?.recommendations) ? data.recommendations : []))
      .catch(() => setRecommendations([]));
  }, [user]);

  const update = (mutate: (params: URLSearchParams) => void): void => {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        mutate(next);
        return next;
      },
      { replace: true },
    );
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = Object.fromEntries(PRODUCT_CATEGORIES.map((category) => [category, 0]));
    products.forEach((product) => {
      counts[product.category] = (counts[product.category] ?? 0) + 1;
    });
    return counts;
  }, [products]);

  const results = useMemo(() => {
    const term = filters.q.trim().toLowerCase();

    const matches = products.filter((product) => {
      if (term) {
        const haystack = `${product.name} ${product.description} ${product.category} ${(product.tags ?? []).join(' ')}`.toLowerCase();
        if (!haystack.includes(term)) {
          return false;
        }
      }
      if (filters.categories.length > 0 && !filters.categories.includes(product.category)) {
        return false;
      }
      if (filters.min !== null && product.price < filters.min) {
        return false;
      }
      if (filters.max !== null && product.price > filters.max) {
        return false;
      }
      if (filters.inStock && (product.inventory ?? 0) <= 0) {
        return false;
      }
      return true;
    });

    const sorted = [...matches];
    switch (filters.sort) {
      case 'price-asc':
        sorted.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        sorted.sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        sorted.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || (b.reviewCount ?? 0) - (a.reviewCount ?? 0));
        break;
      case 'newest':
        sorted.sort((a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime());
        break;
      default:
        break;
    }
    return sorted;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products, searchParams]);

  const hasActiveFilters = Boolean(filters.q) || filters.categories.length > 0 || filters.min !== null || filters.max !== null || filters.inStock;
  const activeCount = filters.categories.length + (filters.min !== null || filters.max !== null ? 1 : 0) + (filters.inStock ? 1 : 0);

  const clearAll = (): void => update((params) => {
    ['q', 'cat', 'min', 'max', 'stock'].forEach((key) => params.delete(key));
  });

  const toggleCategory = (category: string): void => update((params) => {
    const selected = params.getAll('cat');
    params.delete('cat');
    (selected.includes(category) ? selected.filter((item) => item !== category) : [...selected, category]).forEach((item) => params.append('cat', item));
  });

  const setPrice = (key: 'min' | 'max', value: string): void => update((params) => {
    if (value === '') {
      params.delete(key);
    } else {
      params.set(key, value);
    }
  });

  const setStock = (value: boolean): void => update((params) => {
    if (value) {
      params.set('stock', '1');
    } else {
      params.delete('stock');
    }
  });

  const recommended = useMemo(() => {
    const byId = new Map(products.map((product) => [getProductId(product), product]));
    return recommendations
      .map((entry) => byId.get(entry.productId))
      .filter((product): product is Product => Boolean(product))
      .slice(0, 3);
  }, [products, recommendations]);

  const panelProps: FilterPanelProps = {
    filters,
    counts: categoryCounts,
    onToggleCategory: toggleCategory,
    onPrice: setPrice,
    onStock: setStock,
    onClear: clearAll,
    hasActiveFilters,
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl">Marketplace</h1>
        <p className="mt-1 text-sm text-muted">Compare software, logistics, automation and finance tools from vetted suppliers.</p>
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <form role="search" className="relative flex-1" onSubmit={(event) => event.preventDefault()}>
          <label htmlFor="catalog-search" className="sr-only">Search the catalog</label>
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            id="catalog-search"
            type="search"
            value={filters.q}
            onChange={(event) => update((params) => {
              if (event.target.value) {
                params.set('q', event.target.value);
              } else {
                params.delete('q');
              }
            })}
            placeholder="Search by name, category or tag"
            className="input h-11 pl-9"
          />
        </form>

        <div className="flex gap-2">
          <button type="button" onClick={() => setSheetOpen(true)} className="btn-secondary h-11 flex-1 lg:hidden">
            <Icon name="filter" className="h-4 w-4" />
            Filters{activeCount > 0 ? ` (${activeCount})` : ''}
          </button>
          <div className="flex-1 sm:flex-none">
            <label htmlFor="sort" className="sr-only">Sort products</label>
            <select
              id="sort"
              value={filters.sort}
              onChange={(event) => update((params) => {
                if (event.target.value === 'featured') {
                  params.delete('sort');
                } else {
                  params.set('sort', event.target.value);
                }
              })}
              className="input h-11 sm:w-52"
            >
              {SORT_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className="hidden lg:block" aria-label="Filters">
          <div className="card sticky top-24 p-4">
            <FilterPanel {...panelProps} />
          </div>
        </aside>

        <section aria-label="Products">
          {hasActiveFilters && (
            <div className="mb-4 flex flex-wrap items-center gap-2" aria-label="Active filters">
              {filters.q && (
                <button type="button" className="chip hover:border-muted" onClick={() => update((params) => params.delete('q'))}>
                  “{filters.q}” <Icon name="close" className="h-3 w-3" /><span className="sr-only">Remove search filter</span>
                </button>
              )}
              {filters.categories.map((category) => (
                <button key={category} type="button" className="chip hover:border-muted" onClick={() => toggleCategory(category)}>
                  {category} <Icon name="close" className="h-3 w-3" /><span className="sr-only">Remove {category} filter</span>
                </button>
              ))}
              {(filters.min !== null || filters.max !== null) && (
                <button type="button" className="chip hover:border-muted" onClick={() => update((params) => { params.delete('min'); params.delete('max'); })}>
                  {filters.min !== null ? formatCurrency(filters.min) : '₹0'} – {filters.max !== null ? formatCurrency(filters.max) : 'any'}
                  <Icon name="close" className="h-3 w-3" /><span className="sr-only">Remove price filter</span>
                </button>
              )}
              {filters.inStock && (
                <button type="button" className="chip hover:border-muted" onClick={() => setStock(false)}>
                  In stock <Icon name="close" className="h-3 w-3" /><span className="sr-only">Remove in-stock filter</span>
                </button>
              )}
              <button type="button" onClick={clearAll} className="text-sm font-medium text-accent hover:underline">Clear all</button>
            </div>
          )}

          {!loading && !error && (
            <p className="mb-4 text-sm text-muted" aria-live="polite">
              {results.length} {results.length === 1 ? 'product' : 'products'}
              {hasActiveFilters ? ' match your filters' : ''}
            </p>
          )}

          {!loading && !error && !hasActiveFilters && recommended.length > 0 && (
            <div className="mb-8">
              <h2 className="mb-3 text-lg">Recommended for you</h2>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {recommended.map((product) => <ProductCard key={getProductId(product)} product={product} />)}
              </div>
              <h2 className="mb-3 mt-8 text-lg">All products</h2>
            </div>
          )}

          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Loading products">
              {Array.from({ length: 6 }, (_, index) => <ProductCardSkeleton key={index} />)}
            </div>
          ) : error ? (
            <ErrorState message={error} onRetry={() => void loadProducts()} />
          ) : products.length === 0 ? (
            <EmptyState
              title="No products are listed yet"
              description="Suppliers publish their catalog from the dashboard. Check back soon, or list the first product yourself."
              actionLabel={user?.role === 'vendor' ? 'Publish a product' : 'Become a supplier'}
              actionTo="/dashboard?tab=catalog"
            />
          ) : results.length === 0 ? (
            <EmptyState
              title="No products match those filters"
              description="Try a broader search, a wider price range, or remove a category."
              actionLabel="Clear all filters"
              onAction={clearAll}
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {results.map((product) => <ProductCard key={getProductId(product)} product={product} />)}
            </div>
          )}
        </section>
      </div>

      {sheetOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="anim-fade absolute inset-0 bg-ink/50" onClick={() => setSheetOpen(false)} aria-hidden="true" />
          <div ref={sheetRef} role="dialog" aria-modal="true" aria-label="Filters" className="anim-sheet absolute inset-x-0 bottom-0 flex max-h-[85vh] flex-col rounded-t-2xl border-t border-line bg-surface shadow-overlay">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 className="text-lg">Filters</h2>
              <button type="button" onClick={() => setSheetOpen(false)} aria-label="Close filters" className="btn-ghost -mr-2 h-9 w-9 !p-0"><Icon name="close" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-5"><FilterPanel {...panelProps} /></div>
            <div className="border-t border-line p-4">
              <button type="button" onClick={() => setSheetOpen(false)} className="btn-primary w-full">Show {results.length} {results.length === 1 ? 'product' : 'products'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

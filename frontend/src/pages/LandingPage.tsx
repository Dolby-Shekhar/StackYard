import { useEffect, useState, type FormEvent, type ReactElement } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { CategoryTiles } from '../components/CategoryTiles';
import { ProductCard } from '../components/ProductCard';
import { Icon } from '../components/Icon';
import { Skeleton } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import { getProductId } from '../lib/format';
import type { Product } from '../lib/types';
import { usePageTitle } from '../lib/usePageTitle';

const CATEGORIES = [
  { name: 'Software', text: 'Procurement, supply-chain and analytics platforms' },
  { name: 'Logistics', text: 'Route planning, warehouse and fulfillment tools' },
  { name: 'Automation', text: 'Workflow and operations automation' },
  { name: 'Finance', text: 'Treasury, risk controls and reporting' },
];

const BUYER_STEPS = [
  { title: 'Search and compare', text: 'Filter by category and price, and check ratings and stock before you decide.' },
  { title: 'Add to cart and check out', text: 'Adjust quantities, review tax and shipping, and place the order in one step.' },
  { title: 'Track every order', text: 'See status, line items and totals for everything you’ve bought.' },
];

const SELLER_STEPS = [
  { title: 'Set up your supplier profile', text: 'Add your company details once. It takes three short steps.' },
  { title: 'Publish your products', text: 'Add descriptions, pricing, images and stock levels to the live catalog.' },
  { title: 'Keep stock and prices current', text: 'Edit listings from your dashboard whenever something changes.' },
];

function StepList({ steps }: { steps: typeof BUYER_STEPS }): ReactElement {
  return (
    <ol className="mt-5 space-y-4">
      {steps.map((step, index) => (
        <li key={step.title} className="flex gap-4">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sunken text-sm font-semibold">{index + 1}</span>
          <div>
            <h4 className="font-semibold">{step.title}</h4>
            <p className="mt-0.5 text-sm text-muted">{step.text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function LandingPage(): ReactElement {
  usePageTitle('');
  const navigate = useNavigate();
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [featured, setFeatured] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/marketplace/products')
      .then(({ data }) => {
        const list: Product[] = Array.isArray(data?.products) ? data.products : [];
        setFeatured([...list].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0)).slice(0, 3));
      })
      .catch(() => setFeatured([]))
      .finally(() => setLoading(false));
  }, []);

  const handleSearch = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/marketplace?q=${encodeURIComponent(trimmed)}` : '/marketplace');
  };

  return (
    <>
      <section className="border-b border-line bg-surface">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:px-8 lg:py-20">
          <div>
            <h1 className="max-w-2xl text-4xl leading-[1.1] sm:text-5xl">Find, compare and buy business tools in one place.</h1>
            <p className="mt-5 max-w-xl text-lg text-muted">
              Search a catalog of software, logistics, automation and finance products. Check out in a few clicks and track every order. Suppliers publish and manage their own listings.
            </p>

            <form onSubmit={handleSearch} role="search" className="mt-8 flex max-w-xl flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <label htmlFor="hero-search" className="sr-only">Search the catalog</label>
                <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
                <input id="hero-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="What does your team need?" className="input h-12 pl-11 text-base" />
              </div>
              <button type="submit" className="btn-primary h-12 px-6 text-base">Search</button>
            </form>

            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted">Browse:</span>
              {CATEGORIES.map((category) => (
                <Link key={category.name} to={`/marketplace?cat=${category.name}`} className="chip hover:border-muted hover:text-ink">{category.name}</Link>
              ))}
            </div>
          </div>

          <CategoryTiles />
        </div>
      </section>

      <section aria-labelledby="top-rated" className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
        <h2 id="top-rated" className="mb-4 text-2xl">Top rated right now</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {loading ? (
            [0, 1, 2].map((key) => <Skeleton key={key} className="h-80 w-full" />)
          ) : featured.length > 0 ? (
            featured.map((product) => <ProductCard key={getProductId(product)} product={product} />)
          ) : (
            <p className="text-sm text-muted">The catalog will appear here once suppliers publish products.</p>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <h2 className="text-2xl sm:text-3xl">Browse by category</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.map((category) => (
            <Link key={category.name} to={`/marketplace?cat=${category.name}`} className="card group flex flex-col p-5 transition-shadow hover:shadow-raised">
              <h3 className="text-lg">{category.name}</h3>
              <p className="mt-1 flex-1 text-sm text-muted">{category.text}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-accent">
                View products <Icon name="arrow" className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-surface">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:px-8">
          <div>
            <h2 className="text-2xl">Buying for your team</h2>
            <StepList steps={BUYER_STEPS} />
          </div>
          <div>
            <h2 className="text-2xl">Selling as a supplier</h2>
            <StepList steps={SELLER_STEPS} />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="card flex flex-col items-start justify-between gap-6 p-8 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-2xl">{user ? 'Pick up where you left off' : 'Ready to get started?'}</h2>
            <p className="mt-1 text-muted">{user ? 'Your cart, orders and catalog are one click away.' : 'Create a free account to buy, or set up a supplier profile to sell.'}</p>
          </div>
          <div className="flex gap-2">
            {user ? (
              <Link to="/dashboard" className="btn-primary h-11 px-6">Go to dashboard</Link>
            ) : (
              <>
                <Link to="/register" className="btn-primary h-11 px-6">Create account</Link>
                <Link to="/marketplace" className="btn-secondary h-11 px-6">Browse first</Link>
              </>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

import { SalesPanel } from '../components/SalesPanel';
import { useCallback, useEffect, useMemo, useState, type ReactElement } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { PageHeader, Skeleton } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import type { Order, Product, Recommendation } from '../lib/types';
import { usePageTitle } from '../lib/usePageTitle';
import { CatalogTab } from './dashboard/CatalogTab';
import { OnboardingTab } from './dashboard/OnboardingTab';
import { OverviewTab } from './dashboard/OverviewTab';

export function DashboardPage(): ReactElement {
  usePageTitle('Dashboard');
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(true);

  const canManageCatalog = user?.role === 'vendor' || user?.role === 'admin';

  const tabs = useMemo(
    () => [
      { id: 'overview', label: 'Overview' },
      canManageCatalog ? { id: 'catalog', label: 'My catalog' } : { id: 'sell', label: 'Sell on the marketplace' },
    ],
    [canManageCatalog],
  );

  const requestedTab = searchParams.get('tab') ?? 'overview';
  const activeTab = tabs.some((tab) => tab.id === requestedTab) ? requestedTab : 'overview';

  const load = useCallback(async (): Promise<void> => {
    const [ordersResponse, productsResponse, recommendationsResponse] = await Promise.all([
      api.get('/marketplace/orders').catch(() => ({ data: { orders: [] } })),
      api.get('/marketplace/products').catch(() => ({ data: { products: [] } })),
      api.get('/marketplace/recommendations').catch(() => ({ data: { recommendations: [] } })),
    ]);

    setOrders(Array.isArray(ordersResponse.data?.orders) ? ordersResponse.data.orders : []);
    setProducts(Array.isArray(productsResponse.data?.products) ? productsResponse.data.products : []);
    setRecommendations(Array.isArray(recommendationsResponse.data?.recommendations) ? recommendationsResponse.data.recommendations : []);
  }, []);

  useEffect(() => {
    setLoading(true);
    load().finally(() => setLoading(false));
  }, [load]);

  const ownProducts = useMemo(
    () => (user?.role === 'admin' ? products : products.filter((product) => String(product.vendorId ?? '') === String(user?.id ?? ''))),
    [products, user?.id, user?.role],
  );

  const firstName = user?.firstName ?? 'there';

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        title={`Welcome back, ${firstName}`}
        description={canManageCatalog ? 'Keep an eye on your listings and your own purchases.' : 'Your orders, recommendations and account in one place.'}
        actions={<Link to="/marketplace" className="btn-secondary">Browse marketplace</Link>}
      />

      <div role="tablist" aria-label="Dashboard sections" className="mb-6 flex gap-1 border-b border-line">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            id={`tab-${tab.id}`}
            role="tab"
            type="button"
            aria-selected={activeTab === tab.id}
            aria-controls={`panel-${tab.id}`}
            onClick={() => setSearchParams(tab.id === 'overview' ? {} : { tab: tab.id }, { replace: true })}
            className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${activeTab === tab.id ? 'border-accent text-ink' : 'border-transparent text-muted hover:text-ink'}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div id={`panel-${activeTab}`} role="tabpanel" aria-labelledby={`tab-${activeTab}`}>
        {loading ? (
          <div className="space-y-4" aria-busy="true" aria-label="Loading dashboard">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[0, 1, 2, 3].map((key) => <Skeleton key={key} className="h-24 w-full" />)}
            </div>
            <Skeleton className="h-64 w-full" />
          </div>
        ) : activeTab === 'catalog' ? (
          <>
            <CatalogTab products={ownProducts} onChanged={() => void load()} />
            <SalesPanel />
          </>
        ) : activeTab === 'sell' ? (
          <OnboardingTab />
        ) : (
          <OverviewTab orders={orders} ownProducts={ownProducts} allProducts={products} recommendations={recommendations} canManageCatalog={canManageCatalog} />
        )}
      </div>
    </div>
  );
}

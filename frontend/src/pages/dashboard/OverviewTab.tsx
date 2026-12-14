import { useMemo, type ReactElement } from 'react';
import { Link } from 'react-router-dom';

import { StatCard, statusBadgeClass } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { formatCurrency, formatDate, getProductId, shortId } from '../../lib/format';
import type { Order, Product, Recommendation } from '../../lib/types';

interface OverviewTabProps {
  orders: Order[];
  ownProducts: Product[];
  allProducts: Product[];
  recommendations: Recommendation[];
  canManageCatalog: boolean;
}

const LOW_STOCK_LIMIT = 5;

export function OverviewTab({ orders, ownProducts, allProducts, recommendations, canManageCatalog }: OverviewTabProps): ReactElement {
  const { user } = useAuth();
  const { count: cartCount } = useCart();

  const sellerStats = useMemo(() => {
    const units = ownProducts.reduce((sum, product) => sum + (product.inventory ?? 0), 0);
    const value = ownProducts.reduce((sum, product) => sum + product.price * (product.inventory ?? 0), 0);
    const low = ownProducts.filter((product) => (product.inventory ?? 0) <= LOW_STOCK_LIMIT).length;
    return { units, value, low };
  }, [ownProducts]);

  const buyerStats = useMemo(() => {
    const active = orders.filter((order) => order.status !== 'cancelled');
    return {
      spent: active.reduce((sum, order) => sum + (order.total ?? 0), 0),
      open: orders.filter((order) => ['pending', 'paid', 'shipped'].includes(order.status ?? 'pending')).length,
    };
  }, [orders]);

  const recommended = useMemo(() => {
    const byId = new Map(allProducts.map((product) => [getProductId(product), product]));
    const top = Math.max(...recommendations.map((entry) => entry.score), 1);
    return recommendations
      .map((entry) => ({ entry, product: byId.get(entry.productId), match: Math.max(1, Math.round((entry.score / top) * 100)) }))
      .filter((item): item is { entry: Recommendation; product: Product; match: number } => Boolean(item.product))
      .slice(0, 3);
  }, [allProducts, recommendations]);

  return (
    <div className="space-y-6">
      <section aria-label="Key numbers" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {canManageCatalog ? (
          <>
            <StatCard label="Active listings" value={String(ownProducts.length)} note={ownProducts.length === 0 ? 'Publish your first product' : undefined} />
            <StatCard label="Units in stock" value={sellerStats.units.toLocaleString()} />
            <StatCard label="Inventory value" value={formatCurrency(sellerStats.value)} note="Price × units on hand" />
            <StatCard label="Low stock" value={String(sellerStats.low)} note={sellerStats.low > 0 ? `${LOW_STOCK_LIMIT} units or fewer` : 'Nothing running low'} />
          </>
        ) : (
          <>
            <StatCard label="Orders placed" value={String(orders.length)} />
            <StatCard label="Total spent" value={formatCurrency(buyerStats.spent)} />
            <StatCard label="Open orders" value={String(buyerStats.open)} note="Not yet delivered" />
            <StatCard label="Items in cart" value={String(cartCount)} />
          </>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <section className="card p-5" aria-labelledby="recent-orders">
            <div className="mb-4 flex items-center justify-between">
              <h2 id="recent-orders" className="text-lg">{canManageCatalog ? 'Your purchases' : 'Recent orders'}</h2>
              {orders.length > 0 && <Link to="/orders" className="text-sm font-medium text-accent hover:underline">View all</Link>}
            </div>
            {orders.length === 0 ? (
              <p className="rounded-lg bg-sunken px-4 py-6 text-center text-sm text-muted">
                No orders yet. <Link to="/marketplace" className="font-medium text-accent hover:underline">Browse the marketplace</Link> to place your first one.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {orders.slice(0, 3).map((order, index) => (
                  <li key={order._id ?? index} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <p className="font-medium">Order #{shortId(order._id)}</p>
                      <p className="text-sm text-muted">{formatDate(order.createdAt)} · {order.items?.length ?? 0} {order.items?.length === 1 ? 'product' : 'products'}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`${statusBadgeClass(order.status)} capitalize`}>{order.status ?? 'pending'}</span>
                      <span className="w-24 text-right font-semibold">{formatCurrency(order.total)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card p-5" aria-labelledby="recommended">
            <h2 id="recommended" className="mb-4 text-lg">Recommended for you</h2>
            {recommended.length === 0 ? (
              <p className="rounded-lg bg-sunken px-4 py-6 text-center text-sm text-muted">Recommendations will show up here as the catalog grows.</p>
            ) : (
              <ul className="divide-y divide-line">
                {recommended.map(({ entry, product, match }) => (
                  <li key={entry.productId} className="flex items-center justify-between gap-4 py-3">
                    <div className="min-w-0">
                      <Link to={`/product/${getProductId(product)}`} className="block truncate font-medium hover:underline">{product.name}</Link>
                      <p className="truncate text-sm text-muted">{entry.reason ?? product.category}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">{formatCurrency(product.price)}</p>
                      <p className="text-xs text-muted">{match}% match</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <section className="card p-5" aria-labelledby="quick-actions">
            <h2 id="quick-actions" className="mb-3 text-lg">Quick actions</h2>
            <div className="flex flex-col gap-2">
              <Link to="/marketplace" className="btn-secondary justify-start">Browse marketplace</Link>
              <Link to="/orders" className="btn-secondary justify-start">View all orders</Link>
              {canManageCatalog ? (
                <Link to="/dashboard?tab=catalog" className="btn-primary justify-start">Manage my catalog</Link>
              ) : (
                <Link to="/dashboard?tab=sell" className="btn-primary justify-start">Start selling</Link>
              )}
            </div>
          </section>

          <section className="card p-5" aria-labelledby="account">
            <h2 id="account" className="mb-3 text-lg">Account</h2>
            <dl className="space-y-3 text-sm">
              <div><dt className="text-muted">Name</dt><dd className="font-medium">{[user?.firstName, user?.lastName].filter(Boolean).join(' ') || 'Not set'}</dd></div>
              <div><dt className="text-muted">Email</dt><dd className="break-all font-medium">{user?.email}</dd></div>
              <div><dt className="text-muted">Role</dt><dd className="font-medium capitalize">{user?.role}</dd></div>
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}

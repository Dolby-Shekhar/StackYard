import { useCallback, useEffect, useMemo, useState, type ReactElement } from 'react';
import { Link } from 'react-router-dom';

import { Icon } from '../components/Icon';
import { EmptyState, ErrorState, PageHeader, Skeleton, statusBadgeClass } from '../components/ui';
import api from '../lib/api';
import { formatCurrency, formatDate, getProductId, shortId } from '../lib/format';
import type { Order, Product } from '../lib/types';
import { usePageTitle } from '../lib/usePageTitle';

function OrderCard({ order, productsById }: { order: Order; productsById: Map<string, Product> }): ReactElement {
  const [open, setOpen] = useState(false);
  const items = order.items ?? [];
  const units = items.reduce((total, item) => total + (item.quantity ?? 0), 0);
  const panelId = `order-${order._id}`;

  return (
    <article className="card overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex w-full flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4 text-left hover:bg-sunken/60"
      >
        <div className="min-w-32">
          <p className="font-semibold">Order #{shortId(order._id)}</p>
          <p className="text-sm text-muted">{formatDate(order.createdAt)}</p>
        </div>
        <span className={`${statusBadgeClass(order.status)} capitalize`}>{order.status ?? 'pending'}</span>
        <p className="text-sm text-muted">{units} {units === 1 ? 'unit' : 'units'} · {items.length} {items.length === 1 ? 'product' : 'products'}</p>
        <p className="ml-auto text-lg font-semibold">{formatCurrency(order.total)}</p>
        <Icon name="chevron-down" className={`h-5 w-5 text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div id={panelId} className="border-t border-line bg-sunken/40 px-5 py-4">
          <ul className="divide-y divide-line">
            {items.map((item, index) => {
              const product = item.productId ? productsById.get(String(item.productId)) : undefined;
              return (
                <li key={`${item.productId}-${index}`} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                  <div className="min-w-0">
                    {product ? (
                      <Link to={`/product/${getProductId(product)}`} className="font-medium hover:underline">{product.name}</Link>
                    ) : (
                      <span className="font-medium">Product {shortId(item.productId)}</span>
                    )}
                    <p className="text-muted">{item.quantity} × {formatCurrency(item.unitPrice)}</p>
                  </div>
                  <span className="font-medium">{formatCurrency(item.totalPrice)}</span>
                </li>
              );
            })}
          </ul>
          <dl className="mt-3 ml-auto max-w-xs space-y-1 border-t border-line pt-3 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatCurrency(order.subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Tax</dt><dd>{formatCurrency(order.tax)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Shipping</dt><dd>{formatCurrency(order.shipping)}</dd></div>
            <div className="flex justify-between font-semibold"><dt>Total</dt><dd>{formatCurrency(order.total)}</dd></div>
          </dl>
        </div>
      )}
    </article>
  );
}

function downloadCsv(orders: Order[]): void {
  const rows = [['Order', 'Date', 'Status', 'Subtotal', 'Tax', 'Shipping', 'Total'], ...orders.map((o) => [shortId(o._id), formatDate(o.createdAt), o.status ?? 'pending', o.subtotal, o.tax, o.shipping, o.total])];
  const csv = rows.map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: 'orders.csv' });
  link.click();
  URL.revokeObjectURL(url);
}

export function OrdersPage(): ReactElement {
  usePageTitle('Orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const [ordersResponse, productsResponse] = await Promise.all([
        api.get('/marketplace/orders'),
        api.get('/marketplace/products').catch(() => ({ data: { products: [] } })),
      ]);
      setOrders(Array.isArray(ordersResponse.data?.orders) ? ordersResponse.data.orders : []);
      setProducts(Array.isArray(productsResponse.data?.products) ? productsResponse.data.products : []);
    } catch {
      setError('We couldn’t load your orders right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const productsById = useMemo(() => new Map(products.map((product) => [getProductId(product), product])), [products]);
  const totalSpent = orders.reduce((sum, order) => sum + (order.status === 'cancelled' ? 0 : order.total ?? 0), 0);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      {orders.length > 0 && (
        <button type="button" className="btn-secondary float-right" onClick={() => downloadCsv(orders)}>Export CSV</button>
      )}
      <PageHeader
        title="Orders"
        description={orders.length > 0 ? `${orders.length} ${orders.length === 1 ? 'order' : 'orders'} · ${formatCurrency(totalSpent)} spent in total` : 'Everything you’ve purchased on the marketplace.'}
        actions={<Link to="/marketplace" className="btn-secondary">Continue shopping</Link>}
      />

      {loading ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading orders">
          {[0, 1, 2].map((key) => <Skeleton key={key} className="h-20 w-full" />)}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : orders.length === 0 ? (
        <EmptyState title="No orders yet" description="When you check out, your orders and their status will show up here." actionLabel="Browse marketplace" actionTo="/marketplace" />
      ) : (
        <div className="space-y-3">
          {orders.map((order, index) => <OrderCard key={order._id ?? index} order={order} productsById={productsById} />)}
        </div>
      )}
    </div>
  );
}

import { useCallback, useEffect, useState, type ReactElement } from 'react';

import { useToast } from '../context/ToastContext';
import api from '../lib/api';
import { formatCurrency, formatDate, shortId } from '../lib/format';
import { statusBadgeClass } from './ui';

interface Sale {
  _id: string;
  createdAt?: string;
  status: string;
  address?: string;
  units: number;
  value: number;
  nextStatuses: string[];
}

export function SalesPanel(): ReactElement {
  const { notify } = useToast();
  const [sales, setSales] = useState<Sale[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    return api.get('/marketplace/sales').then(({ data }) => setSales(data.orders)).catch(() => setFailed(true));
  }, []);
  useEffect(() => void load(), [load]);

  const move = async (id: string, status: string): Promise<void> => {
    setBusy(true);
    try {
      await api.patch(`/marketplace/sales/${id}`, { status });
      notify(`Order #${shortId(id)} marked ${status}.`);
    } catch {
      notify('The order was not updated. Check its current status and try again.', 'error');
    }
    await load();
    setBusy(false);
  };

  return (
    <section aria-labelledby="sales" className="card mt-8 p-5">
      <h2 id="sales" className="text-lg">Customer orders</h2>
      {failed ? (
        <button type="button" className="btn-secondary mt-3" onClick={() => void load()}>Couldn’t load orders. Retry</button>
      ) : !sales?.length ? (
        <p className="mt-2 text-sm text-muted">{sales ? 'No one has ordered your products yet.' : 'Loading orders…'}</p>
      ) : (
        <ul className="mt-3 divide-y divide-line text-sm">
          {sales.map((sale) => (
            <li key={sale._id} className="flex flex-wrap items-center gap-3 py-3">
              <span className="font-semibold">#{shortId(sale._id)}</span>
              <span className="text-muted">{formatDate(sale.createdAt)}, {sale.units} units, {formatCurrency(sale.value)}</span>
              <span className={`${statusBadgeClass(sale.status as 'pending')} capitalize`}>{sale.status}</span>
              {sale.address && <span className="order-last w-full text-muted">Ship to: {sale.address}</span>}
              <span className="ml-auto flex gap-2">
                {sale.nextStatuses.map((status) => (
                  <button key={status} type="button" disabled={busy} className={`${status === 'cancelled' ? 'btn-danger' : 'btn-secondary'} btn-sm`} onClick={() => void move(sale._id, status)}>
                    {status === 'cancelled' ? 'Cancel order' : `Mark ${status}`}
                  </button>
                ))}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

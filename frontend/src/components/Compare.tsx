import { useRef, useSyncExternalStore, type ReactElement } from 'react';
import { Link } from 'react-router-dom';

import { useCart } from '../context/CartContext';
import { formatCurrency, getProductId } from '../lib/format';
import type { Product } from '../lib/types';

const MAX = 3;
let selected: Product[] = [];
const listeners = new Set<() => void>();
const update = (next: Product[]): void => {
  selected = next;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
const useSelected = (): Product[] => useSyncExternalStore(subscribe, () => selected);

export function CompareToggle({ product }: { product: Product }): ReactElement {
  const list = useSelected();
  const id = getProductId(product);
  const on = list.some((p) => getProductId(p) === id);
  return (
    <label className="relative z-10 mt-3 flex w-fit items-center gap-2 text-sm text-muted">
      <input type="checkbox" checked={on} disabled={!on && list.length >= MAX} onChange={() => update(on ? list.filter((p) => getProductId(p) !== id) : [...list, product])} />
      Compare
    </label>
  );
}

const ROWS: Array<[string, (p: Product) => string]> = [
  ['Price', (p) => formatCurrency(p.price)],
  ['Rating', (p) => `${(p.rating ?? 0).toFixed(1)} (${p.reviewCount ?? 0} reviews)`],
  ['In stock', (p) => String(p.inventory ?? 0)],
  ['Category', (p) => p.category],
  ['Tags', (p) => p.tags?.join(', ') || 'None'],
];

export function CompareTray(): ReactElement | null {
  const list = useSelected();
  const { addItem } = useCart();
  const dialog = useRef<HTMLDialogElement>(null);
  if (list.length === 0) return null;

  return (
    <>
      <div className="card tray fixed inset-x-4 bottom-4 z-30 mx-auto flex max-w-xl items-center gap-3 p-3 shadow-raised">
        <p className="min-w-0 flex-1 truncate text-sm">{list.map((p) => p.name).join(', ')}</p>
        <button type="button" className="btn-ghost btn-sm" onClick={() => update([])}>Clear</button>
        <button type="button" className="btn-primary btn-sm" disabled={list.length < 2} onClick={() => dialog.current?.showModal()}>
          {list.length < 2 ? 'Pick one more' : `Compare ${list.length}`}
        </button>
      </div>
      <dialog ref={dialog} aria-label="Product comparison" className="card m-auto w-[min(56rem,94vw)] p-5 text-ink backdrop:bg-black/60">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[32rem] text-left text-sm">
            <thead>
              <tr>
                <td />
                {list.map((p) => (
                  <th key={getProductId(p)} className="p-2">
                    <Link to={`/product/${getProductId(p)}`} onClick={() => dialog.current?.close()} className="hover:underline">{p.name}</Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map(([label, value]) => (
                <tr key={label} className="border-t border-line">
                  <th className="p-2 font-medium text-muted">{label}</th>
                  {list.map((p) => <td key={getProductId(p)} className="p-2">{value(p)}</td>)}
                </tr>
              ))}
              <tr>
                <td />
                {list.map((p) => (
                  <td key={getProductId(p)} className="p-2">
                    <button type="button" className="btn-primary btn-sm" disabled={(p.inventory ?? 0) <= 0} onClick={() => void addItem(getProductId(p), 1)}>Add to cart</button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        <button type="button" className="btn-secondary mt-4" onClick={() => dialog.current?.close()}>Close</button>
      </dialog>
    </>
  );
}

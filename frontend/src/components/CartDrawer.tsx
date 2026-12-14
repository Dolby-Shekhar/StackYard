import { useRef, type ReactElement } from 'react';
import { Link } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { estimateTotals, formatCurrency, getProductImage, shortId } from '../lib/format';
import { useDialog } from '../lib/useDialog';
import { Icon } from './Icon';
import { QuantityStepper } from './ui';

export function CartDrawer(): ReactElement | null {
  const { user } = useAuth();
  const { isOpen, closeCart, lines, subtotal, isLoading, isCheckingOut, placedOrder, setQuantity, removeItem, checkout, clearPlacedOrder } = useCart();
  const panelRef = useRef<HTMLDivElement>(null);
  useDialog(isOpen, closeCart, panelRef);

  if (!isOpen) {
    return null;
  }

  const totals = estimateTotals(subtotal);

  return (
    <div className="fixed inset-0 z-50">
      <div className="anim-fade absolute inset-0 bg-ink/50" onClick={closeCart} aria-hidden="true" />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        className="anim-drawer absolute inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-line bg-surface shadow-overlay"
      >
        <header className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-lg">Your cart</h2>
          <button type="button" onClick={closeCart} aria-label="Close cart" className="btn-ghost -mr-2 h-9 w-9 !p-0">
            <Icon name="close" />
          </button>
        </header>

        {placedOrder ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-ok/10 text-ok">
              <Icon name="check" className="h-7 w-7" />
            </div>
            <h3 className="mt-4 text-xl">Order placed</h3>
            <p className="mt-1 text-sm text-muted">
              Order #{shortId(placedOrder._id)} is confirmed{typeof placedOrder.total === 'number' ? ` for ${formatCurrency(placedOrder.total)}` : ''}. You can follow its status on the orders page.
            </p>
            <div className="mt-6 flex w-full flex-col gap-2">
              <Link to="/orders" className="btn-primary">View my orders</Link>
              <button type="button" onClick={() => { clearPlacedOrder(); closeCart(); }} className="btn-secondary">Keep browsing</button>
            </div>
          </div>
        ) : !user ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <h3 className="text-lg">Sign in to start a cart</h3>
            <p className="mt-1 text-sm text-muted">Your cart is saved to your account so it follows you across devices.</p>
            <div className="mt-5 flex gap-2">
              <Link to="/login" className="btn-primary">Sign in</Link>
              <Link to="/register" className="btn-secondary">Create account</Link>
            </div>
          </div>
        ) : isLoading ? (
          <div className="flex-1 space-y-4 p-5" aria-hidden="true">
            {[0, 1].map((key) => <div key={key} className="skeleton h-24 w-full" />)}
          </div>
        ) : lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-sunken text-muted">
              <Icon name="cart" className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg">Your cart is empty</h3>
            <p className="mt-1 text-sm text-muted">Add a product from the marketplace and it will show up here.</p>
            <Link to="/marketplace" className="btn-primary mt-5">Browse marketplace</Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-line overflow-y-auto px-5">
              {lines.map((line) => {
                const price = line.product?.price ?? line.unitPrice;
                return (
                  <li key={line.productId} className="flex gap-3 py-4">
                    <img
                      src={line.product ? getProductImage(line.product) : ''}
                      alt=""
                      className="h-20 w-20 shrink-0 rounded-lg bg-sunken object-cover"
                    />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <Link to={`/product/${line.productId}`} className="truncate font-medium hover:underline">
                        {line.product?.name ?? 'Product no longer available'}
                      </Link>
                      <p className="text-sm text-muted">{formatCurrency(price)} each</p>
                      <div className="mt-auto flex items-center justify-between pt-2">
                        <QuantityStepper
                          value={line.quantity}
                          max={line.product?.inventory}
                          onChange={(next) => void setQuantity(line.productId, next)}
                          label={`Quantity for ${line.product?.name ?? 'item'}`}
                        />
                        <div className="text-right">
                          <p className="font-semibold">{formatCurrency(price * line.quantity)}</p>
                          <button type="button" onClick={() => void removeItem(line.productId)} className="text-xs text-muted underline-offset-2 hover:text-danger hover:underline">
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <footer className="space-y-3 border-t border-line bg-sunken/50 px-5 py-4">
              <dl className="space-y-1 text-sm">
                <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatCurrency(subtotal)}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Estimated tax (10%)</dt><dd>{formatCurrency(totals.tax)}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Shipping</dt><dd>{formatCurrency(totals.shipping)}</dd></div>
                <div className="flex justify-between border-t border-line pt-2 text-base font-semibold"><dt>Total</dt><dd>{formatCurrency(totals.total)}</dd></div>
              </dl>
              <form
                className="grid grid-cols-2 gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  void checkout(Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>);
                }}
              >
                {[['street', 'Street address', 'col-span-2'], ['city', 'City', ''], ['state', 'State', ''], ['postalCode', 'Postal code', ''], ['country', 'Country', '']].map(([name, label, span]) => (
                  <input key={name} name={name} aria-label={label} placeholder={label} required={name !== 'state'} maxLength={120} className={`input ${span}`} />
                ))}
                <button type="submit" disabled={isCheckingOut} className="col-span-2 btn-primary w-full">
                {isCheckingOut ? 'Placing order…' : `Place order · ${formatCurrency(totals.total)}`}
              </button>
              </form>
              <p className="text-center text-xs text-muted">Tax and shipping are calculated when the order is placed.</p>
            </footer>
          </>
        )}
      </div>
    </div>
  );
}

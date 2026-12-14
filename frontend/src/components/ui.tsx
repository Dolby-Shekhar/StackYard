import type { ReactElement, ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { Icon } from './Icon';

export function Skeleton({ className = '' }: { className?: string }): ReactElement {
  return <div className={`skeleton ${className}`} aria-hidden="true" />;
}

interface EmptyStateProps {
  title: string;
  description?: string;
  actionLabel?: string;
  actionTo?: string;
  onAction?: () => void;
}

export function EmptyState({ title, description, actionLabel, actionTo, onAction }: EmptyStateProps): ReactElement {
  return (
    <div className="card flex flex-col items-center px-6 py-12 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-sunken text-muted">
        <Icon name="package" className="h-6 w-6" />
      </div>
      <h3 className="text-lg">{title}</h3>
      {description && <p className="mt-1 max-w-md text-sm text-muted">{description}</p>}
      {actionLabel && actionTo && (
        <Link to={actionTo} className="btn-primary mt-5">{actionLabel}</Link>
      )}
      {actionLabel && !actionTo && onAction && (
        <button type="button" onClick={onAction} className="btn-primary mt-5">{actionLabel}</button>
      )}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }): ReactElement {
  return (
    <div role="alert" className="card flex flex-col items-center border-danger/30 px-6 py-10 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-danger/10 text-danger">
        <Icon name="alert" className="h-6 w-6" />
      </div>
      <p className="font-medium">{message}</p>
      {onRetry && <button type="button" onClick={onRetry} className="btn-secondary mt-4">Try again</button>}
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }): ReactElement {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, note }: { label: string; value: string; note?: string }): ReactElement {
  return (
    <div className="card p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight">{value}</p>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </div>
  );
}

export function StarRating({ rating, count }: { rating?: number; count?: number }): ReactElement {
  if (!rating) {
    return <span className="text-xs text-muted">No reviews yet</span>;
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-sm" aria-label={`Rated ${rating.toFixed(1)} out of 5${count ? ` from ${count} reviews` : ''}`}>
      <span className="flex text-warn" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((star) => (
          <svg key={star} viewBox="0 0 24 24" className="h-4 w-4" fill={rating >= star - 0.5 ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.6">
            <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9 6.8 19.7l1-5.9L3.5 9.7l5.9-.8z" strokeLinejoin="round" />
          </svg>
        ))}
      </span>
      <span className="font-medium">{rating.toFixed(1)}</span>
      {typeof count === 'number' && <span className="text-muted">({count})</span>}
    </span>
  );
}

interface QuantityStepperProps {
  value: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
  label?: string;
  disabled?: boolean;
}

export function QuantityStepper({ value, min = 1, max = 999, onChange, label = 'Quantity', disabled }: QuantityStepperProps): ReactElement {
  return (
    <div className="inline-flex items-center rounded-lg border border-line bg-surface" role="group" aria-label={label}>
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        disabled={disabled || value <= min}
        aria-label="Decrease quantity"
        className="flex h-9 w-9 items-center justify-center text-muted hover:text-ink disabled:opacity-40"
      >
        <Icon name="minus" className="h-4 w-4" />
      </button>
      <span className="min-w-8 px-1 text-center text-sm font-medium" aria-live="polite">{value}</span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={disabled || value >= max}
        aria-label="Increase quantity"
        className="flex h-9 w-9 items-center justify-center text-muted hover:text-ink disabled:opacity-40"
      >
        <Icon name="plus" className="h-4 w-4" />
      </button>
    </div>
  );
}

export function StockBadge({ inventory }: { inventory?: number }): ReactElement {
  const units = inventory ?? 0;

  if (units <= 0) {
    return <span className="badge-danger">Out of stock</span>;
  }
  if (units <= 10) {
    return <span className="badge-warn">Only {units} left</span>;
  }
  return <span className="badge-ok">In stock</span>;
}

export function statusBadgeClass(status?: string): string {
  switch (status) {
    case 'delivered':
    case 'paid':
      return 'badge-ok';
    case 'shipped':
      return 'badge-neutral';
    case 'cancelled':
      return 'badge-danger';
    default:
      return 'badge-warn';
  }
}

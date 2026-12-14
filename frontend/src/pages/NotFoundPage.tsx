import type { ReactElement } from 'react';
import { Link } from 'react-router-dom';

import { usePageTitle } from '../lib/usePageTitle';

export function NotFoundPage(): ReactElement {
  usePageTitle('Page not found');

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <p className="text-6xl font-bold tracking-tight text-muted/40">404</p>
      <h1 className="mt-4 text-2xl">We can’t find that page</h1>
      <p className="mt-2 text-muted">The link may be out of date, or the page may have moved.</p>
      <div className="mt-6 flex gap-2">
        <Link to="/marketplace" className="btn-primary">Browse marketplace</Link>
        <Link to="/" className="btn-secondary">Go home</Link>
      </div>
    </div>
  );
}

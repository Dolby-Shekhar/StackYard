import type { CSSProperties, ReactElement } from 'react';
import { Link } from 'react-router-dom';

import { tilt } from '../lib/tilt';

const TILES = [
  { name: 'Software', text: 'Platforms and analytics', color: '139 92 246', icon: 'M4 5h16v11H4zM2 20h20' },
  { name: 'Logistics', text: 'Routes and warehouses', color: '20 184 166', icon: 'M2 6h12v10H2zM14 10h4l4 3v3h-8M6 19h.01M18 19h.01' },
  { name: 'Automation', text: 'Workflows and operations', color: '245 158 11', icon: 'M13 2 4 14h7l-1 8 9-12h-7z' },
  { name: 'Finance', text: 'Treasury and reporting', color: '236 72 153', icon: 'M4 20V10M10 20V4M16 20v-7M22 20H2' },
];

/** Category picker: four glass tiles floating at different depths. */
export function CategoryTiles(): ReactElement {
  return (
    <nav aria-label="Browse by category" className="deck-stage" {...tilt}>
      <div className="deck">
        {TILES.map((t, i) => (
          <Link key={t.name} to={`/marketplace?cat=${t.name}`} className="tile" style={{ '--c': t.color, animationDelay: `${i * -1.5}s` } as CSSProperties}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={t.icon} /></svg>
            <span className="text-lg font-semibold">{t.name}</span>
            <span className="text-sm text-muted">{t.text}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}

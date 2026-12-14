import { useEffect, useRef, useState, type FormEvent, type ReactElement } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useTheme } from '../context/ThemeContext';
import { CartDrawer } from './CartDrawer';
import { CompareTray } from './Compare';
import { Icon } from './Icon';

export function Logo(): ReactElement {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label="Stackyard home">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-base font-bold text-on-accent">S</span>
      <span className="hidden text-base font-semibold tracking-tight sm:inline">Stackyard</span>
    </Link>
  );
}

const navLinkClass = ({ isActive }: { isActive: boolean }): string =>
  `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${isActive ? 'bg-sunken text-ink' : 'text-muted hover:text-ink'}`;

function Navbar(): ReactElement {
  const { user, logout } = useAuth();
  const { count, openCart } = useCart();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMenuOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!userMenuOpen) {
      return undefined;
    }

    const onPointerDown = (event: MouseEvent): void => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setUserMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [userMenuOpen]);

  const handleSearch = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/marketplace?q=${encodeURIComponent(trimmed)}` : '/marketplace');
    setMenuOpen(false);
  };

  const onMarketplace = location.pathname === '/marketplace';
  const initials = `${user?.firstName?.[0] ?? user?.email?.[0] ?? '?'}${user?.lastName?.[0] ?? ''}`.toUpperCase();

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Logo />

        <nav className="ml-2 hidden items-center gap-1 md:flex" aria-label="Main">
          <NavLink to="/marketplace" className={navLinkClass}>Marketplace</NavLink>
          {user && <NavLink to="/orders" className={navLinkClass}>Orders</NavLink>}
          {user && <NavLink to="/dashboard" className={navLinkClass}>Dashboard</NavLink>}
        </nav>

        {!onMarketplace && (
          <form onSubmit={handleSearch} role="search" className="relative ml-auto hidden max-w-xs flex-1 lg:block">
            <label htmlFor="nav-search" className="sr-only">Search products</label>
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              id="nav-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search products"
              className="input pl-9"
            />
          </form>
        )}

        <div className={`flex items-center gap-1 ${onMarketplace ? 'ml-auto' : 'lg:ml-0 ml-auto'}`}>
          <button type="button" onClick={toggleTheme} className="btn-ghost h-10 w-10 !p-0" aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
          </button>

          <button type="button" onClick={openCart} className="btn-ghost relative h-10 w-10 !p-0" aria-label={`Open cart, ${count} ${count === 1 ? 'item' : 'items'}`}>
            <Icon name="cart" />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-bold text-on-accent">
                {count > 99 ? '99+' : count}
              </span>
            )}
          </button>

          {user ? (
            <div className="relative ml-1" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen((open) => !open)}
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
                aria-label="Account menu"
                className="flex h-10 items-center gap-2 rounded-lg px-1.5 hover:bg-sunken"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sunken text-xs font-bold">{initials}</span>
                <Icon name="chevron-down" className="hidden h-4 w-4 text-muted sm:block" />
              </button>

              {userMenuOpen && (
                <div role="menu" className="anim-fade absolute right-0 mt-2 w-60 overflow-hidden rounded-xl border border-line bg-surface shadow-overlay">
                  <div className="border-b border-line px-4 py-3">
                    <p className="truncate text-sm font-semibold">{[user.firstName, user.lastName].filter(Boolean).join(' ') || 'Your account'}</p>
                    <p className="truncate text-xs text-muted">{user.email}</p>
                    <span className="badge-neutral mt-2 capitalize">{user.role}</span>
                  </div>
                  <div className="p-1.5">
                    <Link role="menuitem" to="/dashboard" className="block rounded-lg px-3 py-2 text-sm hover:bg-sunken">Dashboard</Link>
                    <Link role="menuitem" to="/orders" className="block rounded-lg px-3 py-2 text-sm hover:bg-sunken">My orders</Link>
                    <button
                      role="menuitem"
                      type="button"
                      onClick={() => { setUserMenuOpen(false); void logout().then(() => navigate('/')); }}
                      className="block w-full rounded-lg px-3 py-2 text-left text-sm text-danger hover:bg-danger/10"
                    >
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="ml-1 hidden items-center gap-2 sm:flex">
              <Link to="/login" className="btn-ghost">Sign in</Link>
              <Link to="/register" className="btn-primary">Create account</Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            className="btn-ghost h-10 w-10 !p-0 md:hidden"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
          >
            <Icon name={menuOpen ? 'close' : 'menu'} />
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="anim-fade border-t border-line bg-surface px-4 py-3 md:hidden">
          <form onSubmit={handleSearch} role="search" className="relative mb-3">
            <label htmlFor="mobile-search" className="sr-only">Search products</label>
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input id="mobile-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products" className="input pl-9" />
          </form>
          <nav className="flex flex-col gap-1" aria-label="Mobile">
            <NavLink to="/marketplace" className={navLinkClass}>Marketplace</NavLink>
            {user && <NavLink to="/orders" className={navLinkClass}>Orders</NavLink>}
            {user && <NavLink to="/dashboard" className={navLinkClass}>Dashboard</NavLink>}
            {!user && <NavLink to="/login" className={navLinkClass}>Sign in</NavLink>}
            {!user && <NavLink to="/register" className={navLinkClass}>Create account</NavLink>}
          </nav>
        </div>
      )}
    </header>
  );
}

function Footer(): ReactElement {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <p>© {new Date().getFullYear()} Stackyard</p>
        <nav className="flex flex-wrap gap-x-6 gap-y-2" aria-label="Footer">
          <Link to="/marketplace" className="hover:text-ink">Marketplace</Link>
          <Link to="/register" className="hover:text-ink">Sell on the marketplace</Link>
          <Link to="/login" className="hover:text-ink">Sign in</Link>
        </nav>
      </div>
    </footer>
  );
}

export function AppLayout(): ReactElement {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only rounded-lg bg-accent px-4 py-2 font-semibold text-on-accent focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70]">
        Skip to main content
      </a>
      <Navbar />
      <main id="main" className="flex-1">
        <div key={location.pathname} className="page-enter"><Outlet /></div>
      </main>
      <Footer />
      <CompareTray />
      <CartDrawer />
    </div>
  );
}

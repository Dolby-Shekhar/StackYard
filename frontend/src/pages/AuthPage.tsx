import { useState, type FormEvent, type ReactElement } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import { Icon } from '../components/Icon';
import { Logo } from '../components/AppLayout';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../lib/api';
import { usePageTitle } from '../lib/usePageTitle';

interface AuthPageProps {
  mode: 'login' | 'register';
}

type SignUpRole = 'buyer' | 'vendor';

const DEMO_ACCOUNTS = [
  { label: 'Buyer', email: 'buyer@marketplace.com' },
  { label: 'Vendor', email: 'vendor@marketplace.com' },
  { label: 'Admin', email: 'admin@marketplace.com' },
];

const ROLE_OPTIONS: Array<{ value: SignUpRole; title: string; text: string }> = [
  { value: 'buyer', title: 'I want to buy', text: 'Search the catalog, compare products and place orders.' },
  { value: 'vendor', title: 'I want to sell', text: 'List your products and manage your own catalog.' },
];

export function AuthPage({ mode }: AuthPageProps): ReactElement {
  const isLogin = mode === 'login';
  usePageTitle(isLogin ? 'Sign in' : 'Create account');

  const navigate = useNavigate();
  const location = useLocation();
  const { login, register } = useAuth();
  const redirectTo = (location.state as { from?: string } | null)?.from ?? '/dashboard';

  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '', role: 'buyer' as SignUpRole });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const setField = (field: keyof typeof form, value: string): void => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      if (isLogin) {
        await login({ email: form.email.trim(), password: form.password });
      } else {
        await register({ firstName: form.firstName.trim(), lastName: form.lastName.trim(), email: form.email.trim(), password: form.password, role: form.role });
      }
      navigate(redirectTo, { replace: true });
    } catch (submitError) {
      setError(getErrorMessage(submitError, isLogin ? 'We couldn’t sign you in. Check your email and password.' : 'We couldn’t create your account. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.1fr]">
      <aside className="hidden flex-col justify-between bg-accent p-12 text-on-accent lg:flex">
        <Link to="/" className="flex items-center gap-2.5 text-lg font-semibold" aria-label="Back to home">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-on-accent text-base font-bold text-accent">S</span>
          Stackyard
        </Link>
        <div>
          <h2 className="max-w-md text-4xl leading-tight">One place to source, buy and sell business tools.</h2>
          <ul className="mt-8 space-y-4 text-on-accent/90">
            {['Search and filter a catalog of vetted suppliers', 'Check out in a few clicks and track every order', 'Publish and manage your own products as a supplier'].map((point) => (
              <li key={point} className="flex items-start gap-3"><Icon name="check" className="mt-0.5 h-5 w-5 shrink-0" />{point}</li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-on-accent/70">© {new Date().getFullYear()} Stackyard</p>
      </aside>

      <main className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden"><Logo /></div>

          <h1 className="text-3xl">{isLogin ? 'Welcome back' : 'Create your account'}</h1>
          <p className="mt-2 text-muted">
            {isLogin ? 'Sign in to manage your cart, orders and catalog.' : 'It takes under a minute. You can change how you use the marketplace later.'}
          </p>

          <form className="mt-8 space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate={false}>
            {!isLogin && (
              <>
                <fieldset>
                  <legend className="field-label">How will you use the marketplace?</legend>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {ROLE_OPTIONS.map((option) => (
                      <label key={option.value} className={`cursor-pointer rounded-xl border p-3 transition-colors ${form.role === option.value ? 'border-accent bg-accent/5 ring-1 ring-accent' : 'border-line hover:border-muted/50'}`}>
                        <input type="radio" name="role" value={option.value} checked={form.role === option.value} onChange={() => setField('role', option.value)} className="sr-only" />
                        <span className="block text-sm font-semibold">{option.title}</span>
                        <span className="mt-0.5 block text-xs text-muted">{option.text}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="firstName" className="field-label">First name</label>
                    <input id="firstName" autoComplete="given-name" value={form.firstName} onChange={(event) => setField('firstName', event.target.value)} className="input" required />
                  </div>
                  <div>
                    <label htmlFor="lastName" className="field-label">Last name</label>
                    <input id="lastName" autoComplete="family-name" value={form.lastName} onChange={(event) => setField('lastName', event.target.value)} className="input" required />
                  </div>
                </div>
              </>
            )}

            <div>
              <label htmlFor="email" className="field-label">Work email</label>
              <input id="email" type="email" autoComplete="email" value={form.email} onChange={(event) => setField('email', event.target.value)} placeholder="you@company.com" className="input" required />
            </div>

            <div>
              <label htmlFor="password" className="field-label">Password</label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  value={form.password}
                  onChange={(event) => setField('password', event.target.value)}
                  minLength={isLogin ? undefined : 8}
                  className="input pr-11"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted hover:text-ink"
                >
                  <Icon name={showPassword ? 'eye-off' : 'eye'} className="h-4 w-4" />
                </button>
              </div>
              {!isLogin && <p className="field-hint">Use at least 8 characters.</p>}
            </div>

            {error && <div role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">{error}</div>}

            <button type="submit" disabled={isSubmitting} className="btn-primary h-11 w-full">
              {isSubmitting ? (isLogin ? 'Signing in…' : 'Creating account…') : isLogin ? 'Sign in' : 'Create account'}
            </button>
          </form>

          {import.meta.env.DEV && isLogin && (
            <div className="mt-6 rounded-xl border border-dashed border-line p-4">
              <p className="text-sm font-medium">Demo accounts (development only)</p>
              <p className="mt-0.5 text-xs text-muted">Fill the form with a seeded account.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {DEMO_ACCOUNTS.map((account) => (
                  <button key={account.email} type="button" className="btn-secondary btn-sm" onClick={() => setForm((current) => ({ ...current, email: account.email, password: 'Password123!' }))}>
                    {account.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <p className="mt-8 text-center text-sm text-muted">
            {isLogin ? 'New here?' : 'Already have an account?'}{' '}
            <Link to={isLogin ? '/register' : '/login'} state={location.state} className="font-semibold text-accent hover:underline">
              {isLogin ? 'Create an account' : 'Sign in'}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}

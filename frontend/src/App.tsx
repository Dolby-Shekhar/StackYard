import type { ReactElement } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';

import { AppLayout } from './components/AppLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { LandingPage } from './pages/LandingPage';
import { MarketplacePage } from './pages/MarketplacePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { OrdersPage } from './pages/OrdersPage';
import { ProductDetailPage } from './pages/ProductDetailPage';

function GuestOnly({ mode }: { mode: 'login' | 'register' }): ReactElement {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (!isLoading && user) {
    // Send people back to the page that asked them to sign in, if there was one.
    const destination = (location.state as { from?: string } | null)?.from ?? '/dashboard';
    return <Navigate to={destination} replace />;
  }

  return <AuthPage mode={mode} />;
}

function AppRoutes(): ReactElement {
  return (
    <Routes>
      <Route path="/login" element={<GuestOnly mode="login" />} />
      <Route path="/register" element={<GuestOnly mode="register" />} />

      <Route element={<AppLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/marketplace" element={<MarketplacePage />} />
        <Route path="/product/:productId" element={<ProductDetailPage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/orders" element={<OrdersPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

function App(): ReactElement {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <ToastProvider>
            <CartProvider>
              <AppRoutes />
            </CartProvider>
          </ToastProvider>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;

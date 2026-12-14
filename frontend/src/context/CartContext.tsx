import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import api, { getErrorMessage } from '../lib/api';
import type { CartItem, Order, Product } from '../lib/types';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

export interface CartLine extends CartItem {
  product?: Product;
}

interface CartContextValue {
  lines: CartLine[];
  count: number;
  subtotal: number;
  isLoading: boolean;
  isOpen: boolean;
  isCheckingOut: boolean;
  placedOrder: Order | null;
  openCart: () => void;
  closeCart: () => void;
  addItem: (productId: string, quantity?: number) => Promise<boolean>;
  setQuantity: (productId: string, quantity: number) => Promise<void>;
  removeItem: (productId: string) => Promise<void>;
  checkout: (address: Record<string, string>) => Promise<void>;
  clearPlacedOrder: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }): ReactElement {
  const { user } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [lines, setLines] = useState<CartLine[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const productCache = useRef(new Map<string, Product>());

  const refresh = useCallback(async (): Promise<void> => {
    const { data } = await api.get('/marketplace/cart');
    const items: CartItem[] = Array.isArray(data?.cart?.items) ? data.cart.items : [];

    const missing = items.filter((item) => !productCache.current.has(String(item.productId)));
    await Promise.all(
      missing.map(async (item) => {
        try {
          const response = await api.get(`/marketplace/products/${item.productId}`);
          if (response.data?.product) {
            productCache.current.set(String(item.productId), response.data.product as Product);
          }
        } catch {
          // A deleted product still shows as a line item, just without its details.
        }
      }),
    );

    setLines(items.map((item) => ({ ...item, productId: String(item.productId), product: productCache.current.get(String(item.productId)) })));
  }, []);

  useEffect(() => {
    if (!user) {
      setLines([]);
      setPlacedOrder(null);
      return;
    }

    setIsLoading(true);
    refresh()
      .catch(() => setLines([]))
      .finally(() => setIsLoading(false));
  }, [user, refresh]);

  // Close the drawer whenever the person navigates to another page.
  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  const addItem = useCallback(
    async (productId: string, quantity = 1): Promise<boolean> => {
      if (!user) {
        notify('Sign in to add items to your cart.', 'info');
        navigate('/login', { state: { from: `${location.pathname}${location.search}` } });
        return false;
      }

      try {
        await api.post('/marketplace/cart', { productId, quantity });
        await refresh();
        setPlacedOrder(null);
        setIsOpen(true);
        return true;
      } catch (error) {
        notify(getErrorMessage(error, 'Could not add this item to your cart.'), 'error');
        return false;
      }
    },
    [user, notify, navigate, refresh, location.pathname, location.search],
  );

  const setQuantity = useCallback(
    async (productId: string, quantity: number): Promise<void> => {
      try {
        await api.patch(`/marketplace/cart/${productId}`, { quantity });
        await refresh();
      } catch (error) {
        notify(getErrorMessage(error, 'Could not update the quantity.'), 'error');
      }
    },
    [notify, refresh],
  );

  const removeItem = useCallback(
    async (productId: string): Promise<void> => {
      try {
        await api.delete(`/marketplace/cart/${productId}`);
        await refresh();
      } catch (error) {
        notify(getErrorMessage(error, 'Could not remove this item.'), 'error');
      }
    },
    [notify, refresh],
  );

  const checkout = useCallback(async (address: Record<string, string>): Promise<void> => {
    setIsCheckingOut(true);
    try {
      const { data } = await api.post('/marketplace/checkout', { address });
      setPlacedOrder((data?.order ?? {}) as Order);
      setLines([]);
    } catch (error) {
      notify(getErrorMessage(error, 'Checkout failed. Your cart has not been charged.'), 'error');
      await refresh().catch(() => undefined);
    } finally {
      setIsCheckingOut(false);
    }
  }, [notify, refresh]);

  const value = useMemo<CartContextValue>(
    () => ({
      lines,
      count: lines.reduce((total, line) => total + line.quantity, 0),
      subtotal: lines.reduce((total, line) => total + line.quantity * (line.product?.price ?? line.unitPrice), 0),
      isLoading,
      isOpen,
      isCheckingOut,
      placedOrder,
      openCart: () => setIsOpen(true),
      closeCart: () => setIsOpen(false),
      addItem,
      setQuantity,
      removeItem,
      checkout,
      clearPlacedOrder: () => setPlacedOrder(null),
    }),
    [lines, isLoading, isOpen, isCheckingOut, placedOrder, addItem, setQuantity, removeItem, checkout],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error('useCart must be used inside CartProvider');
  }

  return context;
}

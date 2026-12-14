export interface Product {
  _id?: string;
  id?: string;
  name: string;
  category: string;
  description: string;
  price: number;
  inventory?: number;
  vendorId?: string;
  tags?: string[];
  rating?: number;
  reviewCount?: number;
  imageUrl?: string | null;
  images?: Array<string | null>;
  createdAt?: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
  unitPrice: number;
  variantSku?: string | null;
}

export interface OrderItem {
  productId?: string;
  quantity?: number;
  unitPrice?: number;
  totalPrice?: number;
}

export interface Order {
  _id?: string;
  status?: 'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled';
  items?: OrderItem[];
  subtotal?: number;
  tax?: number;
  shipping?: number;
  total?: number;
  createdAt?: string;
}

export interface Recommendation {
  productId: string;
  score: number;
  reason?: string;
  name?: string;
  category?: string;
}

export interface Review {
  _id?: string;
  rating: number;
  comment: string;
  sentiment?: 'positive' | 'neutral' | 'negative';
  createdAt?: string;
}

export const PRODUCT_CATEGORIES = ['Software', 'Logistics', 'Automation', 'Finance'] as const;

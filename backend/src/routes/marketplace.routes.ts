import { Router } from 'express';

import {
  addToCart,
  checkout,
  createProduct,
  createReview,
  deleteProduct,
  getCart,
  getOrderById,
  getProductById,
  getRecommendations,
  listOrders,
  listProducts,
  listReviewsByProduct,
  removeFromCart,
  updateCartItem,
  updateProduct,
} from '../controllers/marketplaceController';
import { listSales, updateOrderStatus } from '../controllers/salesController';
import { requireAuth, requireRole } from '../middleware/auth';

const marketplaceRouter = Router();

marketplaceRouter.get('/products', listProducts);
marketplaceRouter.get('/products/:productId', getProductById);
marketplaceRouter.post('/products', requireAuth, requireRole(['vendor', 'admin']), createProduct);
marketplaceRouter.patch('/products/:productId', requireAuth, requireRole(['vendor', 'admin']), updateProduct);
marketplaceRouter.delete('/products/:productId', requireAuth, requireRole(['vendor', 'admin']), deleteProduct);

marketplaceRouter.get('/cart', requireAuth, getCart);
marketplaceRouter.post('/cart', requireAuth, addToCart);
marketplaceRouter.patch('/cart/:productId', requireAuth, updateCartItem);
marketplaceRouter.delete('/cart/:productId', requireAuth, removeFromCart);

marketplaceRouter.post('/checkout', requireAuth, checkout);
marketplaceRouter.get('/orders', requireAuth, listOrders);
marketplaceRouter.get('/orders/:orderId', requireAuth, getOrderById);

marketplaceRouter.get('/sales', requireAuth, requireRole(['vendor', 'admin']), listSales);
marketplaceRouter.patch('/sales/:orderId', requireAuth, requireRole(['vendor', 'admin']), updateOrderStatus);

marketplaceRouter.post('/reviews', requireAuth, createReview);
marketplaceRouter.get('/reviews/:productId', listReviewsByProduct);
marketplaceRouter.get('/recommendations', requireAuth, getRecommendations);

export default marketplaceRouter;

import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';

import { AppError } from '../utils/AppError';
import { CartModel } from '../models/Cart';
import { OrderModel } from '../models/Order';
import { ProductModel } from '../models/Product';
import { RecommendationModel } from '../models/Recommendation';
import { ReviewModel } from '../models/Review';
import { RecommendationService } from '../services/recommendationService';

const recommendationService = new RecommendationService();

export const listProducts = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { search, category } = req.query as {
      search?: string;
      category?: string;
    };

    const filter: Record<string, unknown> = { isPublished: true };
    if (category) {
      filter.category = category;
    }

    if (search) {
      filter.$text = { $search: search };
    }

    const products = await ProductModel.find(filter)
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    res.status(200).json({ success: true, products });
  } catch (error) {
    next(error);
  }
};

export const getProductById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { productId } = req.params;
    const product = await ProductModel.findById(productId).lean();

    if (!product) {
      next(new AppError(404, 'Product not found'));
      return;
    }

    res.status(200).json({ success: true, product });
  } catch (error) {
    next(error);
  }
};

export const createProduct = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      next(new AppError(401, 'Authentication required'));
      return;
    }

    const { name, description, category, tags, price, inventory, imageUrl, images } = req.body as {
      name: string;
      description: string;
      category: string;
      tags?: string[];
      price: number;
      inventory: number;
      imageUrl?: string | null;
      images?: string[] | null;
    };

    if (!name || !description || !category || typeof price !== 'number' || typeof inventory !== 'number') {
      next(new AppError(400, 'Name, description, category, price, and inventory are required'));
      return;
    }

    const normalizedTags = Array.isArray(tags) ? tags.map((tag) => String(tag).trim()).filter(Boolean) : [];
    const normalizedImages = Array.isArray(images)
      ? images.map((image) => String(image).trim()).filter(Boolean)
      : [];
    const primaryImage = typeof imageUrl === 'string' && imageUrl.trim() ? imageUrl.trim() : normalizedImages[0] ?? null;

    const product = await ProductModel.create({
      vendorId: userId,
      organizationId: userId,
      name,
      slug: `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${Date.now().toString(36)}`,
      description,
      category,
      tags: normalizedTags,
      imageUrl: primaryImage,
      images: normalizedImages.length > 0 ? normalizedImages : primaryImage ? [primaryImage] : [],
      price,
      inventory,
      isPublished: true,
    });

    res.status(201).json({ success: true, product });
  } catch (error) {
    next(error);
  }
};

export const updateProduct = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { productId } = req.params;
    const existing = await ProductModel.findById(productId);

    if (!existing) {
      next(new AppError(404, 'Product not found'));
      return;
    }

    if (req.user?.role !== 'admin' && String(existing.vendorId) !== String(req.user?.userId)) {
      next(new AppError(403, 'You can only edit your own products'));
      return;
    }

    const allowedFields = ['name', 'description', 'category', 'tags', 'price', 'inventory', 'imageUrl', 'images', 'isPublished', 'compareAtPrice'];
    const body = req.body as Record<string, unknown>;
    const updatePayload = Object.fromEntries(allowedFields.filter((field) => field in body).map((field) => [field, body[field]]));

    const product = await ProductModel.findByIdAndUpdate(productId, updatePayload, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({ success: true, product });
  } catch (error) {
    next(error);
  }
};

export const deleteProduct = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { productId } = req.params;
    const existing = await ProductModel.findById(productId);

    if (!existing) {
      next(new AppError(404, 'Product not found'));
      return;
    }

    if (req.user?.role !== 'admin' && String(existing.vendorId) !== String(req.user?.userId)) {
      next(new AppError(403, 'You can only delete your own products'));
      return;
    }

    await existing.deleteOne();
    res.status(200).json({ success: true, message: 'Product deleted successfully' });
  } catch (error) {
    next(error);
  }
};

export const getCart = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user?.userId ? String(req.user.userId) : null;
    if (!userId) {
      next(new AppError(401, 'Authentication required'));
      return;
    }

    const cart = await CartModel.findOne({ $or: [{ userId }, { user: userId }] }).lean();
    res.status(200).json({ success: true, cart: cart ?? { userId, items: [] } });
  } catch (error) {
    next(error);
  }
};

export const addToCart = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user?.userId ? String(req.user.userId) : null;
    if (!userId) {
      next(new AppError(401, 'Authentication required'));
      return;
    }

    const { productId, quantity = 1, variantSku } = req.body as {
      productId: string;
      quantity?: number;
      variantSku?: string | null;
    };

    if (!Number.isInteger(quantity) || quantity < 1) {
      next(new AppError(400, 'Quantity must be a whole number of at least 1'));
      return;
    }

    const product = await ProductModel.findById(productId);
    if (!product) {
      next(new AppError(404, 'Product not found'));
      return;
    }

    if (product.inventory < 1) {
      next(new AppError(400, `${product.name} is out of stock`));
      return;
    }

    let cart = await CartModel.findOne({ $or: [{ userId }, { user: userId }] });
    if (!cart) {
      cart = await CartModel.create({
        userId,
        items: [{ productId, quantity, unitPrice: product.price, variantSku: variantSku ?? null }],
      });
      res.status(201).json({ success: true, cart });
      return;
    }

    const existingItem = cart.items.find((item) => String(item.productId) === productId && item.variantSku === (variantSku ?? null));
    if ((existingItem?.quantity ?? 0) + quantity > product.inventory) {
      next(new AppError(400, `Only ${product.inventory} units of ${product.name} are available`));
      return;
    }

    if (existingItem) {
      existingItem.quantity += quantity;
    } else {
      cart.items.push({ productId, quantity, unitPrice: product.price, variantSku: variantSku ?? null });
    }

    await cart.save();
    res.status(200).json({ success: true, cart });
  } catch (error) {
    next(error);
  }
};

export const updateCartItem = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      next(new AppError(401, 'Authentication required'));
      return;
    }

    const { productId } = req.params;
    const { quantity } = req.body as { quantity?: number };

    if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 1) {
      next(new AppError(400, 'Quantity must be a whole number of at least 1'));
      return;
    }

    const cart = await CartModel.findOne({ userId });
    const item = cart?.items.find((entry) => String(entry.productId) === productId);

    if (!cart || !item) {
      next(new AppError(404, 'Item not found in cart'));
      return;
    }

    const product = await ProductModel.findById(productId);
    if (product && quantity > product.inventory) {
      next(new AppError(400, `Only ${product.inventory} units of ${product.name} are available`));
      return;
    }

    item.quantity = quantity;
    await cart.save();
    res.status(200).json({ success: true, cart });
  } catch (error) {
    next(error);
  }
};

export const removeFromCart = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      next(new AppError(401, 'Authentication required'));
      return;
    }

    const { productId } = req.params;
    const cart = await CartModel.findOne({ userId });

    if (!cart) {
      next(new AppError(404, 'Cart not found'));
      return;
    }

    cart.items = cart.items.filter((item) => String(item.productId) !== productId) as typeof cart.items;
    await cart.save();
    res.status(200).json({ success: true, cart });
  } catch (error) {
    next(error);
  }
};

export const checkout = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      next(new AppError(401, 'Authentication required'));
      return;
    }

    const input = ((req.body as { address?: Record<string, unknown> } | undefined)?.address ?? {});
    const address = Object.fromEntries(['street', 'city', 'state', 'postalCode', 'country'].map((key) => [key, String(input[key] ?? '').trim().slice(0, 120)]));
    if (!address.street || !address.city || !address.postalCode || !address.country) {
      next(new AppError(400, 'Enter the street, city, postal code and country for delivery'));
      return;
    }

    const session = await mongoose.startSession();
    let order;

    try {
      // withTransaction retries when two buyers hit the same stock at once.
      await session.withTransaction(async () => {
        const cart = await CartModel.findOne({ userId }).session(session);
        if (!cart || cart.items.length === 0) {
          throw new AppError(400, 'Cart is empty');
        }

        // One at a time: parallel operations are not supported inside a transaction.
        const items = [];
        for (const item of cart.items) {
          const product = await ProductModel.findById(item.productId).session(session);
          if (!product || product.inventory < item.quantity) {
            throw new AppError(400, `Not enough stock for ${product?.name ?? 'a product in your cart'}`);
          }

          product.inventory -= item.quantity;
          await product.save({ session });

          items.push({
            productId: product._id,
            variantSku: item.variantSku,
            quantity: item.quantity,
            unitPrice: product.price,
            totalPrice: product.price * item.quantity,
          });
        }

        const subtotal = items.reduce((sum, item) => sum + item.totalPrice, 0);
        const tax = subtotal * 0.1;
        const shipping = subtotal > 0 ? 99 : 0;
        const total = subtotal + tax + shipping;

        order = await OrderModel.create(
          [{ userId, items, status: 'pending', subtotal, tax, shipping, total, organizationId: null, fulfillmentAddress: address }],
          { session },
        );

        await CartModel.updateOne({ userId }, { $set: { items: [] } }, { session });
      });
    } finally {
      await session.endSession();
    }

    res.status(201).json({ success: true, order: order?.[0] });
  } catch (error) {
    next(error);
  }
};

export const listOrders = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      next(new AppError(401, 'Authentication required'));
      return;
    }

    const orders = await OrderModel.find({ userId }).sort({ createdAt: -1 }).lean();
    res.status(200).json({ success: true, orders });
  } catch (error) {
    next(error);
  }
};

export const getOrderById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      next(new AppError(401, 'Authentication required'));
      return;
    }

    const order = await OrderModel.findOne({ _id: req.params.orderId, userId }).lean();
    if (!order) {
      next(new AppError(404, 'Order not found'));
      return;
    }

    res.status(200).json({ success: true, order });
  } catch (error) {
    next(error);
  }
};

export const createReview = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      next(new AppError(401, 'Authentication required'));
      return;
    }

    const { productId, rating, comment } = req.body as {
      productId: string;
      rating: number;
      comment: string;
    };

    const product = await ProductModel.findById(productId);
    if (!product) {
      next(new AppError(404, 'Product not found'));
      return;
    }

    const [purchased, reviewed] = await Promise.all([
      OrderModel.exists({ userId, 'items.productId': product._id, status: 'delivered' }),
      ReviewModel.exists({ userId, productId: product._id }),
    ]);
    if (!purchased) {
      next(new AppError(403, 'You can review a product after it is delivered'));
      return;
    }
    if (reviewed) {
      next(new AppError(409, 'You have already reviewed this product'));
      return;
    }

    const sentiment = await recommendationService.analyzeReviewSentiment(comment);
    const review = await ReviewModel.create({
      productId,
      userId,
      rating,
      comment,
      sentiment: sentiment.sentiment,
      sentimentScore: sentiment.score,
    });

    const allReviews = await ReviewModel.find({ productId }).lean();
    const averageRating = allReviews.reduce((sum, item) => sum + item.rating, 0) / allReviews.length;
    product.rating = Number(averageRating.toFixed(2));
    product.reviewCount = allReviews.length;
    await product.save();

    res.status(201).json({ success: true, review });
  } catch (error) {
    next(error);
  }
};

export const listReviewsByProduct = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { productId } = req.params;
    const reviews = await ReviewModel.find({ productId }).sort({ createdAt: -1 }).lean();
    res.status(200).json({ success: true, reviews });
  } catch (error) {
    next(error);
  }
};

export const getRecommendations = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      next(new AppError(401, 'Authentication required'));
      return;
    }

    const entries = await recommendationService.generateForUser(userId);
    const recommendation = await RecommendationModel.findOne({ userId }).sort({ createdAt: -1 }).lean();

    res.status(200).json({
      success: true,
      recommendations: entries,
      cached: recommendation,
    });
  } catch (error) {
    next(error);
  }
};

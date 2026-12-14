import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';

import { OrderModel } from '../models/Order';
import { ProductModel } from '../models/Product';
import { AppError } from '../utils/AppError';
import { nextStatuses } from '../utils/orderStatus';

const ownProductIds = async (userId: string): Promise<string[]> =>
  (await ProductModel.find({ vendorId: userId }).select('_id').lean()).map((p) => String(p._id));

/** Orders containing the vendor's products (admins see all). */
export const listSales = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const isAdmin = req.user?.role === 'admin';
    const own = isAdmin ? [] : await ownProductIds(String(req.user?.userId));
    const orders = await OrderModel.find(isAdmin ? {} : { 'items.productId': { $in: own } }).sort({ createdAt: -1 }).limit(50).lean();

    res.status(200).json({
      success: true,
      orders: orders.map((order) => {
        // A vendor only sees their own lines, and can only move an order that is entirely theirs.
        const items = isAdmin ? order.items : order.items.filter((item) => own.includes(String(item.productId)));
        const canUpdate = items.length === order.items.length;
        return {
          _id: order._id,
          createdAt: (order as { createdAt?: Date }).createdAt,
          status: order.status,
          address: Object.values((order.fulfillmentAddress as object) ?? {}).filter(Boolean).join(', '),
          units: items.reduce((sum, item) => sum + item.quantity, 0),
          value: items.reduce((sum, item) => sum + item.totalPrice, 0),
          nextStatuses: canUpdate ? nextStatuses(order.status ?? 'pending') : [],
        };
      }),
    });
  } catch (error) {
    next(error);
  }
};

export const updateOrderStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const session = await mongoose.startSession();
  try {
    const status = String((req.body as { status?: unknown }).status);
    await session.withTransaction(async () => {
      const order = await OrderModel.findById(req.params.orderId).session(session);
      if (!order) throw new AppError(404, 'Order not found');

      if (req.user?.role !== 'admin') {
        const own = await ownProductIds(String(req.user?.userId));
        if (!order.items.every((item) => own.includes(String(item.productId)))) {
          throw new AppError(403, 'You can only update orders made up of your own products');
        }
      }
      if (!nextStatuses(order.status ?? 'pending').includes(status)) {
        throw new AppError(400, `An order that is ${order.status} cannot be marked ${status}`);
      }

      if (status === 'cancelled') {
        for (const item of order.items) {
          await ProductModel.updateOne({ _id: item.productId }, { $inc: { inventory: item.quantity } }, { session });
        }
      }
      order.status = status as typeof order.status;
      await order.save({ session });
    });
    res.status(200).json({ success: true });
  } catch (error) {
    next(error);
  } finally {
    await session.endSession();
  }
};

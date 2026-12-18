import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../db.js';
import { optionalAuth, requireAdmin, requireAuth, requireCsrf } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { orderCreateSchema, orderStatusSchema } from '../validators.js';

export const orderRouter = Router();

orderRouter.post('/', optionalAuth, requireCsrf, validate(orderCreateSchema), async (req, res, next) => {
  try {
    const quantities = new Map();
    for (const item of req.body.items) {
      quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
    }

    const order = await prisma.$transaction(async (transaction) => {
      const products = await transaction.product.findMany({
        where: { id: { in: [...quantities.keys()] }, isActive: true },
      });
      if (products.length !== quantities.size) {
        const error = new Error('One or more products are unavailable');
        error.status = 409;
        throw error;
      }

      let subtotal = new Prisma.Decimal(0);
      const items = products.map((product) => {
        const quantity = quantities.get(product.id);
        if (product.stock < quantity) {
          const error = new Error(`${product.name} does not have enough stock`);
          error.status = 409;
          throw error;
        }
        const lineTotal = product.price.mul(quantity);
        subtotal = subtotal.add(lineTotal);
        return {
          productId: product.id,
          productName: product.name,
          quantity,
          unit: product.unit,
          unitPrice: product.price,
          lineTotal,
        };
      });

      const deliveryFee = new Prisma.Decimal(process.env.DELIVERY_FEE_PI ?? '0');
      if (!deliveryFee.isFinite() || deliveryFee.isNegative()) {
        throw new Error('DELIVERY_FEE_PI must be a non-negative decimal');
      }

      for (const [productId, quantity] of quantities) {
        const result = await transaction.product.updateMany({
          where: { id: productId, isActive: true, stock: { gte: quantity } },
          data: { stock: { decrement: quantity } },
        });
        if (result.count !== 1) {
          const error = new Error('Product stock changed during checkout; please retry');
          error.status = 409;
          throw error;
        }
      }

      return transaction.order.create({
        data: {
          customerName: req.body.customerName,
          customerEmail: req.body.customerEmail,
          customerPhone: req.body.customerPhone,
          deliveryAddress: req.body.deliveryAddress,
          deliveryInstructions: req.body.deliveryInstructions,
          subtotal,
          deliveryFee,
          total: subtotal.add(deliveryFee),
          ...(req.user?.sub ? { userId: req.user.sub } : {}),
          items: { create: items },
          delivery: { create: {} },
        },
        include: { items: true, delivery: true },
      });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

    return res.status(201).json({
      order: {
        id: order.id,
        reference: order.reference,
        status: order.status,
        currency: order.currency,
        subtotal: order.subtotal.toString(),
        deliveryFee: order.deliveryFee.toString(),
        total: order.total.toString(),
        items: order.items.map((item) => ({
          productId: item.productId,
          name: item.productName,
          quantity: item.quantity,
          unit: item.unit,
          unitPrice: item.unitPrice.toString(),
          lineTotal: item.lineTotal.toString(),
        })),
      },
    });
  } catch (error) {
    return next(error);
  }
});

orderRouter.get('/', requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      include: { items: true, payments: true, delivery: true },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return res.json({ orders });
  } catch (error) {
    return next(error);
  }
});

orderRouter.get('/:reference', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const order = await prisma.order.findUnique({
      where: { reference: req.params.reference },
      include: { items: true, payments: true, delivery: true },
    });

    orderRouter.patch('/:reference/status', requireAuth, requireCsrf, requireAdmin, validate(orderStatusSchema), async (req, res, next) => {
      try {
        const result = await prisma.$transaction(async (transaction) => {
          const order = await transaction.order.findUnique({
            where: { reference: req.params.reference },
            include: { items: true, payments: true },
          });
          if (!order) {
            const error = new Error('Order not found');
            error.status = 404;
            throw error;
          }

          const nextStatus = req.body.status;
          const transitions = {
            PAID: ['PROCESSING'],
            PROCESSING: ['SHIPPED'],
            SHIPPED: ['DELIVERED'],
            PENDING_PAYMENT: ['CANCELLED', 'PAYMENT_FAILED'],
          };
          if (!transitions[order.status]?.includes(nextStatus)) {
            const error = new Error(`Cannot change order status from ${order.status} to ${nextStatus}`);
            error.status = 409;
            throw error;
          }
          if (['CANCELLED', 'PAYMENT_FAILED'].includes(nextStatus)
            && order.payments.some((payment) => ['APPROVED', 'COMPLETED'].includes(payment.status))) {
            const error = new Error('An order with a pending or completed payment cannot be cancelled as unpaid');
            error.status = 409;
            throw error;
          }
          if (['CANCELLED', 'PAYMENT_FAILED'].includes(nextStatus) && order.piUserUid) {
            const error = new Error('Orders with an initialized Pi payment must be reconciled before cancellation');
            error.status = 409;
            throw error;
          }

          const updated = await transaction.order.update({
            where: { id: order.id },
            data: { status: nextStatus },
            select: { id: true, reference: true, status: true },
          });
          if (nextStatus === 'CANCELLED' || nextStatus === 'PAYMENT_FAILED') {
            for (const item of order.items) {
              await transaction.product.update({
                where: { id: item.productId },
                data: { stock: { increment: item.quantity } },
              });
            }
            await transaction.delivery.updateMany({
              where: { orderId: order.id },
              data: { status: nextStatus },
            });
          } else if (nextStatus === 'SHIPPED' || nextStatus === 'DELIVERED') {
            await transaction.delivery.updateMany({
              where: { orderId: order.id },
              data: {
                status: nextStatus,
                ...(nextStatus === 'DELIVERED' ? { deliveredAt: new Date() } : {}),
              },
            });
          }
          return updated;
        });
        return res.json({ order: result });
      } catch (error) {
        return next(error);
      }
    });
    if (!order) return res.status(404).json({ error: 'Order not found' });
    return res.json({ order });
  } catch (error) {
    return next(error);
  }
});

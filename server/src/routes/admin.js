import { Router } from 'express';
import { prisma } from '../db.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

export const adminRouter = Router();

adminRouter.get('/dashboard', requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const [
      totalOrders,
      pendingOrders,
      completedOrders,
      paidRevenue,
      activeProducts,
      recentOrders,
    ] = await Promise.all([
      prisma.order.count(),
      prisma.order.count({ where: { status: 'PENDING_PAYMENT' } }),
      prisma.order.count({ where: { status: 'DELIVERED' } }),
      prisma.order.aggregate({
        where: { status: { in: ['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'] } },
        _sum: { total: true },
      }),
      prisma.product.count({ where: { isActive: true } }),
      prisma.order.findMany({
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: {
          reference: true,
          customerName: true,
          total: true,
          currency: true,
          status: true,
          createdAt: true,
        },
      }),
    ]);

    return res.json({
      metrics: {
        totalOrders,
        pendingOrders,
        completedOrders,
        activeProducts,
        revenue: paidRevenue._sum.total?.toString() ?? '0',
      },
      recentOrders,
    });
  } catch (error) {
    return next(error);
  }
});

adminRouter.get('/products', requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const products = await prisma.product.findMany({
      include: { category: true, images: { orderBy: { sortOrder: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    });
    return res.json({ products });
  } catch (error) {
    return next(error);
  }
});

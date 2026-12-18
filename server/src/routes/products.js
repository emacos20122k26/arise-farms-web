import { Router } from 'express';
import { prisma } from '../db.js';
import { requireAdmin, requireAuth, requireCsrf } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  categorySchema,
  productCreateSchema,
  productQuerySchema,
  productUpdateSchema,
} from '../validators.js';

export const productRouter = Router();

productRouter.get('/categories', async (_req, res, next) => {
  try {
    const categories = await prisma.productCategory.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true, slug: true },
    });
    return res.json({ categories });
  } catch (error) {
    return next(error);
  }
});

productRouter.post('/categories', requireAuth, requireCsrf, requireAdmin, validate(categorySchema), async (req, res, next) => {
  try {
    const category = await prisma.productCategory.create({ data: req.body });
    return res.status(201).json({ category });
  } catch (error) {
    return next(error);
  }
});

productRouter.get('/', validate(productQuerySchema, 'query'), async (req, res, next) => {
  try {
    const { category, search, sort } = req.validatedQuery;
    const orderBy = sort === 'price-asc'
      ? { price: 'asc' }
      : sort === 'price-desc'
        ? { price: 'desc' }
        : sort === 'newest'
          ? { createdAt: 'desc' }
          : { name: 'asc' };
    const products = await prisma.product.findMany({
      where: {
        isActive: true,
        ...(category ? { category: { slug: category } } : {}),
        ...(search ? { OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
        ] } : {}),
      },
      include: { category: true, images: { orderBy: { sortOrder: 'asc' } } },
      orderBy,
    });
    return res.json({ products });
  } catch (error) {
    return next(error);
  }
});

productRouter.get('/:id', async (req, res, next) => {
  try {
    const product = await prisma.product.findFirst({
      where: { id: req.params.id, isActive: true },
      include: { category: true, images: { orderBy: { sortOrder: 'asc' } } },
    });
    if (!product) return res.status(404).json({ error: 'Product not found' });
    return res.json({ product });
  } catch (error) {
    return next(error);
  }
});

productRouter.post('/', requireAuth, requireCsrf, requireAdmin, validate(productCreateSchema), async (req, res, next) => {
  try {
    const { images, ...data } = req.body;
    const product = await prisma.product.create({
      data: {
        ...data,
        price: data.price,
        images: { create: images },
      },
      include: { category: true, images: true },
    });
    return res.status(201).json({ product });
  } catch (error) {
    return next(error);
  }
});

productRouter.patch('/:id', requireAuth, requireCsrf, requireAdmin, validate(productUpdateSchema), async (req, res, next) => {
  try {
    const { images, ...data } = req.body;
    const exists = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!exists) return res.status(404).json({ error: 'Product not found' });
    const product = await prisma.$transaction(async (transaction) => {
      if (images) {
        await transaction.productImage.deleteMany({ where: { productId: req.params.id } });
      }
      return transaction.product.update({
        where: { id: req.params.id },
        data: {
          ...data,
          ...(images ? { images: { create: images } } : {}),
        },
        include: { category: true, images: true },
      });
    });
    return res.json({ product });
  } catch (error) {
    return next(error);
  }
});

productRouter.delete('/:id', requireAuth, requireCsrf, requireAdmin, async (req, res, next) => {
  try {
    await prisma.product.update({ where: { id: req.params.id }, data: { isActive: false } });
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
});

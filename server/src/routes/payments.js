import { Router } from 'express';
import { prisma } from '../db.js';
import { requireAdmin, requireAuth, requireCsrf } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { piRequest, verifyPiAccessToken } from '../pi-platform.js';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { piInitializeSchema } from '../validators.js';
import { config } from '../config.js';

export const paymentRouter = Router();

function decimalEquals(value, expected) {
  try {
    return new Prisma.Decimal(value).equals(expected);
  } catch {
    return false;
  }
}

const approveSchema = z.object({
  paymentId: z.string().min(1).max(200),
  orderReference: z.string().min(1).max(100),
  accessToken: z.string().min(1).max(4096),
});

const completeSchema = z.object({
  paymentId: z.string().min(1).max(200),
  txid: z.string().min(1).max(200),
});

const reconcileSchema = z.object({
  paymentId: z.string().min(1).max(200),
});

const incompleteSchema = z.object({
  paymentId: z.string().min(1).max(200),
});

const cancelSchema = approveSchema;

const failureSchema = z.object({
  paymentId: z.string().min(1).max(200).optional(),
  orderReference: z.string().min(1).max(100),
});

async function ensureApprovedPayment(paymentId, order, payerUid, payerUsername) {
  if (order.status !== 'PENDING_PAYMENT' || order.piUserUid !== payerUid) {
    const error = new Error('Order is not available for this Pi account');
    error.status = 409;
    throw error;
  }

  const providerPayment = await piRequest(`/payments/${encodeURIComponent(paymentId)}`);
  const matchesOrder = decimalEquals(providerPayment.amount, order.total)
    && providerPayment.user_uid === payerUid
    && providerPayment.metadata?.orderReference === order.reference
    && providerPayment.status?.developer_completed !== true;
  if (!matchesOrder) {
    const error = new Error('Pi payment does not match this order');
    error.status = 400;
    throw error;
  }

  const existing = await prisma.payment.findUnique({ where: { providerPaymentId: paymentId } });
  if (existing && (existing.orderId !== order.id || existing.payerUid !== payerUid)) {
    const error = new Error('Payment is already associated with another order');
    error.status = 409;
    throw error;
  }

  const approved = providerPayment.status?.developer_approved === true
    ? providerPayment
    : await piRequest(`/payments/${encodeURIComponent(paymentId)}/approve`, { method: 'POST' });
  if (existing) {
    return prisma.payment.update({
      where: { id: existing.id },
      data: {
        status: 'APPROVED',
        payerUid,
        payerUsername: payerUsername ?? null,
        paymentMethod: 'PI',
        network: config.piSandbox ? 'TESTNET' : 'MAINNET',
        rawProviderData: approved,
        events: { create: { type: 'APPROVED', payload: approved } },
      },
    });
  }
  return prisma.payment.create({
    data: {
      orderId: order.id,
      providerPaymentId: paymentId,
      payerUid,
      payerUsername: payerUsername ?? null,
      amount: order.total,
      status: 'APPROVED',
      paymentMethod: 'PI',
      network: config.piSandbox ? 'TESTNET' : 'MAINNET',
      rawProviderData: approved,
      events: { create: { type: 'APPROVED', payload: approved } },
    },
  });
}

async function completeApprovedPayment(paymentId, txid) {
  const payment = await prisma.payment.findUnique({
    where: { providerPaymentId: paymentId },
    include: { order: true },
  });
  if (!payment) {
    const error = new Error('Payment not found');
    error.status = 404;
    throw error;
  }
  if (payment.status === 'COMPLETED') {
    if (payment.transactionId !== txid) {
      const error = new Error('Payment was completed with another transaction');
      error.status = 409;
      throw error;
    }
    return { paid: true, orderReference: payment.order.reference };
  }
  if (payment.status !== 'APPROVED' || payment.order.status !== 'PENDING_PAYMENT') {
    const error = new Error('Payment is not ready for completion');
    error.status = 409;
    throw error;
  }

  const providerPayment = await piRequest(`/payments/${encodeURIComponent(paymentId)}`);
  const transactionId = providerPayment.transaction?.txid ?? providerPayment.transaction_id;
  if (!decimalEquals(providerPayment.amount, payment.amount)
    || providerPayment.user_uid !== payment.payerUid
    || providerPayment.metadata?.orderReference !== payment.order.reference
    || transactionId !== txid) {
    const error = new Error('Pi transaction does not match the approved payment');
    error.status = 400;
    throw error;
  }

  const completed = providerPayment.status?.developer_completed === true
    ? providerPayment
    : await piRequest(`/payments/${encodeURIComponent(paymentId)}/complete`, {
      method: 'POST',
      body: { txid },
    });

  try {
    const order = await prisma.$transaction(async (transaction) => {
      await transaction.payment.update({
        where: { id: payment.id, status: 'APPROVED' },
        data: {
          status: 'COMPLETED',
          transactionId: txid,
          rawProviderData: completed,
          events: { create: { type: 'COMPLETED', payload: completed } },
        },
      });
      return transaction.order.update({
        where: { id: payment.orderId, status: 'PENDING_PAYMENT' },
        data: { status: 'PAID' },
        select: { reference: true },
      });
    });
    return { paid: true, orderReference: order.reference };
  } catch (error) {
    const current = await prisma.payment.findUnique({
      where: { providerPaymentId: paymentId },
      include: { order: true },
    });
    if (current?.status === 'COMPLETED'
      && current.transactionId === txid
      && current.order.status === 'PAID') {
      return { paid: true, orderReference: current.order.reference };
    }
    throw error;
  }
}

paymentRouter.get('/config', (_req, res) => {
  res.json({
    sandbox: config.piSandbox,
    enabled: config.piPaymentEnabled && Boolean(config.piApiKey),
    network: config.piSandbox ? 'TESTNET' : 'MAINNET',
  });
});

paymentRouter.get('/status/:paymentId', requireAuth, async (req, res, next) => {
  try {
    const payment = await prisma.payment.findUnique({
      where: { providerPaymentId: req.params.paymentId },
      include: { order: true },
    });
    if (!payment) return res.status(404).json({ error: 'Payment not found' });

    const user = await prisma.user.findUnique({
      where: { id: req.user.sub },
      select: { piUid: true },
    });
    const ownsOrder = payment.order.userId === req.user.sub
      || (user?.piUid && payment.payerUid === user.piUid);
    if (!ownsOrder) return res.status(403).json({ error: 'Payment is not associated with this account' });

    return res.json({
      paymentId: payment.providerPaymentId,
      localStatus: payment.status,
      paid: payment.status === 'COMPLETED' && payment.order.status === 'PAID',
      orderReference: payment.order.reference,
      orderStatus: payment.order.status,
      amount: payment.amount.toString(),
      currency: payment.currency,
      paymentMethod: payment.paymentMethod,
      network: payment.network,
      transactionId: payment.transactionId,
      updatedAt: payment.updatedAt,
    });
  } catch (error) {
    return next(error);
  }
});

async function initializePiPayment(req, res, next) {
  try {
    if (!config.piPaymentEnabled || !config.piApiKey) {
      return res.status(503).json({ error: 'Pi payments are not configured on this server' });
    }
    const { orderReference, accessToken } = req.body;
    const piUser = await verifyPiAccessToken(accessToken);
    const order = await prisma.order.findUnique({ where: { reference: orderReference } });
    if (!order || order.status !== 'PENDING_PAYMENT') {
      return res.status(409).json({ error: 'Order is unavailable for payment' });
    }
    if (!order.userId || order.userId !== req.user.sub) {
      return res.status(403).json({ error: 'Order is not associated with this account' });
    }
    if (order.piUserUid && order.piUserUid !== piUser.uid) {
      return res.status(409).json({ error: 'Order is associated with another Pi account' });
    }
    await prisma.order.update({
      where: { id: order.id },
      data: { piUserUid: piUser.uid },
    });
    return res.json({
      amount: order.total.toString(),
      currency: order.currency,
      memo: `Arise Farms order ${order.reference}`,
      metadata: { orderReference: order.reference },
    });
  } catch (error) {
    return next(error);
  }
}

paymentRouter.post('/initialize', requireAuth, requireCsrf, validate(piInitializeSchema), initializePiPayment);
paymentRouter.post('/create-order', requireAuth, requireCsrf, validate(piInitializeSchema), initializePiPayment);

paymentRouter.post('/approve', requireAuth, requireCsrf, validate(approveSchema), async (req, res, next) => {
  try {
    const { paymentId, orderReference, accessToken } = req.body;
    const piUser = await verifyPiAccessToken(accessToken);
    const order = await prisma.order.findUnique({
      where: { reference: orderReference },
    });
    if (!order || order.status !== 'PENDING_PAYMENT') {
      return res.status(409).json({ error: 'Order is unavailable for payment' });
    }
    if (order.piUserUid !== piUser.uid) {
      return res.status(403).json({ error: 'Pi account does not match the initialized order' });
    }
    if (order.userId && order.userId !== req.user.sub) {
      return res.status(403).json({ error: 'Payment is not associated with this account' });
    }

    const payment = await ensureApprovedPayment(paymentId, order, piUser.uid, piUser.username);
    return res.json({ approved: true, paymentId: payment.id });
  } catch (error) {
    return next(error);
  }
});

paymentRouter.post('/complete', requireAuth, requireCsrf, validate(completeSchema), async (req, res, next) => {
  try {
    const payment = await prisma.payment.findUnique({
      where: { providerPaymentId: req.body.paymentId },
      include: { order: true },
    });
    if (!payment || (payment.order.userId && payment.order.userId !== req.user.sub)) {
      return res.status(403).json({ error: 'Payment is not associated with this account' });
    }
    const result = await completeApprovedPayment(req.body.paymentId, req.body.txid);
    return res.json(result);
  } catch (error) {
    return next(error);
  }
});

paymentRouter.post('/incomplete', requireAuth, requireCsrf, validate(incompleteSchema), async (req, res, next) => {
  try {
    const providerPayment = await piRequest(`/payments/${encodeURIComponent(req.body.paymentId)}`);
    const reference = providerPayment.metadata?.orderReference;
    if (!reference || !providerPayment.user_uid) {
      return res.status(400).json({ error: 'Incomplete Pi payment has no valid order metadata' });
    }
    const order = await prisma.order.findUnique({ where: { reference } });
    if (!order || order.piUserUid !== providerPayment.user_uid) {
      return res.status(403).json({ error: 'Pi payment is not associated with a valid order' });
    }
    if (order.userId && order.userId !== req.user.sub) {
      return res.status(403).json({ error: 'Payment is not associated with this account' });
    }
    const txid = providerPayment.transaction?.txid ?? providerPayment.transaction_id;
    const existing = await prisma.payment.findUnique({
      where: { providerPaymentId: req.body.paymentId },
    });
    if (existing?.status === 'COMPLETED') {
      return res.json({ paid: true, orderReference: order.reference });
    }
    if (!existing || providerPayment.status?.developer_completed !== true) {
      await ensureApprovedPayment(
        req.body.paymentId,
        order,
        providerPayment.user_uid,
        providerPayment.user_username ?? providerPayment.username,
      );
    }
    if (!txid) return res.json({ paid: false, status: 'PENDING' });
    return res.json(await completeApprovedPayment(req.body.paymentId, txid));
  } catch (error) {
    return next(error);
  }
});

paymentRouter.post('/cancel', requireAuth, requireCsrf, validate(cancelSchema), async (req, res, next) => {
  try {
    const { paymentId, orderReference, accessToken } = req.body;
    const piUser = await verifyPiAccessToken(accessToken);
    const order = await prisma.order.findUnique({
      where: { reference: orderReference },
      include: { items: true },
    });
    if (!order || order.status !== 'PENDING_PAYMENT' || order.piUserUid !== piUser.uid) {
      return res.status(409).json({ error: 'Order cannot be cancelled' });
    }
    const providerPayment = await piRequest(`/payments/${encodeURIComponent(paymentId)}`);
    const txid = providerPayment.transaction?.txid ?? providerPayment.transaction_id;
    if (providerPayment.user_uid !== piUser.uid
      || providerPayment.metadata?.orderReference !== order.reference
      || providerPayment.status?.developer_approved === true
      || providerPayment.status?.developer_completed === true
      || txid) {
      return res.status(409).json({ error: 'Payment may already be in progress and cannot be cancelled' });
    }
    const approvedRecord = await prisma.payment.findUnique({ where: { providerPaymentId: paymentId } });
    if (approvedRecord?.status === 'APPROVED' || approvedRecord?.status === 'COMPLETED') {
      return res.status(409).json({ error: 'Approved payments cannot be cancelled here' });
    }

    await prisma.payment.upsert({
      where: { providerPaymentId: paymentId },
      update: {
        status: 'CANCELLED',
        payerUid: piUser.uid,
        payerUsername: piUser.username ?? null,
        paymentMethod: 'PI',
        network: config.piSandbox ? 'TESTNET' : 'MAINNET',
      },
      create: {
        orderId: order.id,
        providerPaymentId: paymentId,
        payerUid: piUser.uid,
        payerUsername: piUser.username ?? null,
        amount: order.total,
        currency: order.currency,
        status: 'CANCELLED',
        paymentMethod: 'PI',
        network: config.piSandbox ? 'TESTNET' : 'MAINNET',
      },
    });

    await prisma.$transaction(async (transaction) => {
      const cancelled = await transaction.order.updateMany({
        where: { id: order.id, status: 'PENDING_PAYMENT' },
        data: { status: 'CANCELLED' },
      });
      if (!cancelled.count) {
        const error = new Error('Order cannot be cancelled');
        error.status = 409;
        throw error;
      }
      for (const item of order.items) {
        await transaction.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
      }
      await transaction.delivery.updateMany({
        where: { orderId: order.id },
        data: { status: 'CANCELLED' },
      });
    });
    return res.json({ cancelled: true, orderReference: order.reference });
  } catch (error) {
    return next(error);
  }
});

paymentRouter.post('/failure', requireAuth, requireCsrf, validate(failureSchema), async (req, res, next) => {
  try {
    const order = await prisma.order.findUnique({
      where: { reference: req.body.orderReference },
      include: { items: true },
    });
    if (!order || (order.userId && order.userId !== req.user.sub)) {
      return res.status(403).json({ error: 'Order is not associated with this account' });
    }
    if (req.body.paymentId) {
      await prisma.payment.upsert({
        where: { providerPaymentId: req.body.paymentId },
        update: { status: 'FAILED' },
        create: {
          orderId: order.id,
          providerPaymentId: req.body.paymentId,
          amount: order.total,
          currency: order.currency,
          status: 'FAILED',
          paymentMethod: 'PI',
          network: config.piSandbox ? 'TESTNET' : 'MAINNET',
        },
      });
    }
    return res.json({ failed: true, orderReference: order.reference });
  } catch (error) {
    return next(error);
  }
});

paymentRouter.post('/reconcile', requireAuth, requireCsrf, requireAdmin, validate(reconcileSchema), async (req, res, next) => {
  try {
    const payment = await prisma.payment.findUnique({
      where: { providerPaymentId: req.body.paymentId },
      include: { order: true },
    });
    if (!payment) return res.status(404).json({ error: 'Payment not found' });
    const providerPayment = await piRequest(`/payments/${encodeURIComponent(payment.providerPaymentId)}`);
    const txid = providerPayment.transaction?.txid ?? providerPayment.transaction_id;
    if (payment.status === 'APPROVED' && txid) {
      const completion = await completeApprovedPayment(payment.providerPaymentId, txid);
      return res.json({
        paymentId: payment.id,
        localStatus: 'COMPLETED',
        completion,
        providerPayment,
      });
    }
    return res.json({
      paymentId: payment.id,
      localStatus: payment.status,
      providerPayment,
    });
  } catch (error) {
    return next(error);
  }
});

paymentRouter.get('/', requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const payments = await prisma.payment.findMany({
      include: { order: { select: { reference: true, status: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return res.json({ payments });
  } catch (error) {
    return next(error);
  }
});

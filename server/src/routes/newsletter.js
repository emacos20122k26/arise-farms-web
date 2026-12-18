import { createHash, randomBytes } from 'node:crypto';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { prisma } from '../db.js';
import { config } from '../config.js';
import { sendEmail } from '../email.js';
import { requireCsrf } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { newsletterSchema } from '../validators.js';

export const newsletterRouter = Router();

const newsletterLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});

function tokenHash(token) {
  return createHash('sha256').update(token).digest('hex');
}

function confirmationPage(action, token, message) {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Arise Farms newsletter</title><body><main><h1>${message}</h1><form method="post" action="/api/newsletter/${action}"><input type="hidden" name="token" value="${token}"><button type="submit">Confirm</button></form></main></body></html>`;
}

newsletterRouter.post('/subscribe', newsletterLimit, requireCsrf, validate(newsletterSchema), async (req, res, next) => {
  try {
    const email = req.body.email;
    const current = await prisma.newsletterSubscriber.findUnique({ where: { email } });
    if (current?.subscribedAt && !current.unsubscribedAt) {
      return res.json({ message: 'This email is already subscribed.' });
    }

    const confirmationToken = randomBytes(32).toString('hex');
    const unsubscribeToken = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await prisma.newsletterSubscriber.upsert({
      where: { email },
      create: {
        email,
        confirmationTokenHash: tokenHash(confirmationToken),
        confirmationExpiresAt: expiresAt,
        unsubscribeTokenHash: tokenHash(unsubscribeToken),
      },
      update: {
        subscribedAt: null,
        unsubscribedAt: null,
        confirmationTokenHash: tokenHash(confirmationToken),
        confirmationExpiresAt: expiresAt,
        unsubscribeTokenHash: tokenHash(unsubscribeToken),
      },
    });

    const confirmUrl = `${config.publicApiUrl}/api/newsletter/confirm?token=${confirmationToken}`;
    const unsubscribeUrl = `${config.publicApiUrl}/api/newsletter/unsubscribe?token=${unsubscribeToken}`;
    await sendEmail({
      to: email,
      subject: 'Confirm your Arise Farms newsletter subscription',
      text: `Confirm your subscription within 24 hours: ${confirmUrl}\n\nUnsubscribe at any time: ${unsubscribeUrl}`,
      html: `<p>Confirm your Arise Farms newsletter subscription within 24 hours.</p><p><a href="${confirmUrl}">Confirm subscription</a></p><p><a href="${unsubscribeUrl}">Unsubscribe</a></p>`,
    });
    return res.status(202).json({ message: 'Check your email to confirm the subscription.' });
  } catch (error) {
    return next(error);
  }
});

newsletterRouter.get('/confirm', newsletterLimit, (req, res) => {
  const token = typeof req.query.token === 'string' ? req.query.token : '';
  if (!/^[a-f0-9]{64}$/.test(token)) return res.status(400).send('Invalid or expired confirmation link.');
  return res.type('html').send(confirmationPage('confirm', token, 'Confirm newsletter subscription'));
});

newsletterRouter.post('/confirm', newsletterLimit, async (req, res, next) => {
  try {
    const token = typeof req.body.token === 'string' ? req.body.token : '';
    if (!/^[a-f0-9]{64}$/.test(token)) return res.status(400).send('Invalid or expired confirmation link.');
    const result = await prisma.newsletterSubscriber.updateMany({
      where: {
        confirmationTokenHash: tokenHash(token),
        confirmationExpiresAt: { gt: new Date() },
        unsubscribedAt: null,
      },
      data: {
        subscribedAt: new Date(),
        confirmationTokenHash: null,
        confirmationExpiresAt: null,
      },
    });
    if (!result.count) return res.status(400).send('Invalid or expired confirmation link.');
    return res.type('html').send('<!doctype html><html lang="en"><meta charset="utf-8"><title>Confirmed</title><body><p>Your newsletter subscription is confirmed.</p></body></html>');
  } catch (error) {
    return next(error);
  }
});

newsletterRouter.get('/unsubscribe', newsletterLimit, (req, res) => {
  const token = typeof req.query.token === 'string' ? req.query.token : '';
  if (!/^[a-f0-9]{64}$/.test(token)) return res.status(400).send('Invalid unsubscribe link.');
  return res.type('html').send(confirmationPage('unsubscribe', token, 'Unsubscribe from newsletter'));
});

newsletterRouter.post('/unsubscribe', newsletterLimit, async (req, res, next) => {
  try {
    const token = typeof req.body.token === 'string' ? req.body.token : '';
    if (!/^[a-f0-9]{64}$/.test(token)) return res.status(400).send('Invalid unsubscribe link.');
    const result = await prisma.newsletterSubscriber.updateMany({
      where: { unsubscribeTokenHash: tokenHash(token), unsubscribedAt: null },
      data: {
        unsubscribedAt: new Date(),
        confirmationTokenHash: null,
        confirmationExpiresAt: null,
        unsubscribeTokenHash: null,
      },
    });
    if (!result.count) return res.status(400).send('Invalid or previously used unsubscribe link.');
    return res.type('html').send('<!doctype html><html lang="en"><meta charset="utf-8"><title>Unsubscribed</title><body><p>You have been unsubscribed.</p></body></html>');
  } catch (error) {
    return next(error);
  }
});

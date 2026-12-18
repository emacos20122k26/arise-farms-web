import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { prisma } from '../db.js';
import { validate } from '../middleware/validate.js';
import { contactSchema } from '../validators.js';

export const contactRouter = Router();

contactRouter.post('/', rateLimit({
  windowMs: Number(process.env.CONTACT_RATE_LIMIT_WINDOW_MS ?? 900000),
  limit: Number(process.env.CONTACT_RATE_LIMIT_MAX ?? 5),
  standardHeaders: 'draft-8',
  legacyHeaders: false,
}), validate(contactSchema), async (req, res, next) => {
  try {
    const message = await prisma.contactMessage.create({ data: req.body });
    return res.status(201).json({ id: message.id, message: 'Your message has been received.' });
  } catch (error) {
    return next(error);
  }
});

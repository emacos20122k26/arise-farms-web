import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { rateLimit } from 'express-rate-limit';
import { prisma } from '../db.js';
import { config } from '../config.js';
import { requireAuth, requireCsrf } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { loginSchema, registerSchema, piAuthenticationSchema } from '../validators.js';
import { verifyPiAccessToken } from '../pi-platform.js';

export const authRouter = Router();

const cookieOptions = {
  httpOnly: true,
  secure: config.isProduction,
  sameSite: config.isProduction ? 'none' : 'lax',
  path: '/',
};
const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});
const dummyPasswordHash = '$2b$12$C6UzMDM.H6dfI/f/IKcEe.9d1c5xvR5L0tG6b5G9Yv4NlB2b9YkW';

function issueSession(res, user) {
  const token = jwt.sign(
    { sub: user.id, role: user.role, email: user.email },
    config.sessionSecret,
    { expiresIn: '12h' },
  );
  res.cookie('session', token, { ...cookieOptions, maxAge: 12 * 60 * 60 * 1000 });
}

authRouter.get('/csrf', (_req, res) => {
  const token = randomBytes(32).toString('hex');
  res.cookie('csrf', token, {
    httpOnly: false,
    secure: config.isProduction,
    sameSite: config.isProduction ? 'none' : 'lax',
    path: '/',
  });
  res.json({ token });
});

authRouter.post('/register', authRateLimit, requireCsrf, validate(registerSchema), async (req, res, next) => {
  try {
    const passwordHash = await bcrypt.hash(req.body.password, 12);
    const user = await prisma.user.create({
      data: {
        name: req.body.name,
        email: req.body.email,
        passwordHash,
      },
      select: { id: true, name: true, email: true, role: true },
    });
    issueSession(res, user);
    return res.status(201).json({ user });
  } catch (error) {
    return next(error);
  }
});

authRouter.post('/login', authRateLimit, requireCsrf, validate(loginSchema), async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { email: req.body.email } });
    const validPassword = await bcrypt.compare(
      req.body.password,
      user?.passwordHash ?? dummyPasswordHash,
    );
    if (!user || !validPassword) return res.status(401).json({ error: 'Invalid email or password' });

    issueSession(res, user);
    return res.json({
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    return next(error);
  }
});

authRouter.post('/logout', requireCsrf, (_req, res) => {
  res.clearCookie('session', cookieOptions);
  res.status(204).end();
});

async function handlePiAuthentication(req, res, next) {
  try {
    const piUser = await verifyPiAccessToken(req.body.accessToken);
    const piUid = typeof piUser?.uid === 'string' ? piUser.uid.trim() : '';
    const piUsername = typeof piUser?.username === 'string' ? piUser.username.trim() : '';
    if (!piUid) {
      return res.status(502).json({ error: 'Pi authentication response was invalid' });
    }

    let user = await prisma.user.findUnique({ where: { piUid } });
    if (user) {
      if (piUsername && user.name !== piUsername) {
        user = await prisma.user.update({
          where: { id: user.id },
          data: { name: piUsername },
        });
      }
    } else {
      try {
        user = await prisma.user.create({
          data: {
            name: piUsername || 'Pi Customer',
            piUid,
            role: 'CUSTOMER',
          },
        });
      } catch (error) {
        if (error?.code === 'P2002') {
          user = await prisma.user.findUnique({ where: { piUid } });
        } else {
          throw error;
        }
      }
    }

    if (!user) {
      return res.status(502).json({ error: 'Unable to establish the Pi customer account' });
    }

    issueSession(res, user);
    return res.json({
      user: { id: user.id, name: user.name, email: user.email, role: user.role, piUid: user.piUid },
    });
  } catch (error) {
    return next(error);
  }
}

authRouter.post('/pi/authenticate', authRateLimit, requireCsrf, validate(piAuthenticationSchema), handlePiAuthentication);
authRouter.post('/pi/oauth', authRateLimit, requireCsrf, validate(piAuthenticationSchema), handlePiAuthentication);

authRouter.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.sub },
      select: { id: true, name: true, email: true, role: true, piUid: true },
    });
    if (!user) return res.status(401).json({ error: 'Authentication required' });
    return res.json({ user });
  } catch (error) {
    return next(error);
  }
});

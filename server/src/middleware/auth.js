import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { prisma } from '../db.js';
import { markAuthenticatedRequest } from '../connection-monitor.js';

export async function requireAuth(req, res, next) {
  const token = req.cookies.session;
  if (!token) return res.status(401).json({ error: 'Authentication required' });

  let payload;
  try {
    payload = jwt.verify(token, config.sessionSecret);
  } catch {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, role: true, name: true },
    });
    if (!user) return res.status(401).json({ error: 'Authentication required' });
    req.user = { sub: user.id, email: user.email, role: user.role, name: user.name };
    markAuthenticatedRequest(req);
    return next();
  } catch (error) {
    return next(error);
  }
}

export async function optionalAuth(req, _res, next) {
  const token = req.cookies.session;
  if (!token) return next();
  try {
    const payload = jwt.verify(token, config.sessionSecret);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, role: true, name: true },
    });
    if (user) req.user = { sub: user.id, email: user.email, role: user.role, name: user.name };
  } catch {
    // An invalid optional session is treated as unauthenticated.
  }
  return next();
}

export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Administrator access required' });
  }
  return next();
}

export function requireCsrf(req, res, next) {
  const cookieToken = req.cookies.csrf;
  const headerToken = req.get('x-csrf-token');
  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    return res.status(403).json({ error: 'CSRF validation failed' });
  }
  return next();
}

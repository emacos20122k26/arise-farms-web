const recentRequests = new Map();
const activeSessions = new Map();

export function connectionMonitor(req, res, next) {
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
  const now = new Date();
  recentRequests.set(clientIp, {
    clientIp,
    connectedAt: recentRequests.get(clientIp)?.connectedAt ?? now,
    lastRequestAt: now,
    authenticated: recentRequests.get(clientIp)?.authenticated ?? false,
  });
  res.on('finish', () => {
    const existing = recentRequests.get(clientIp);
    if (existing) existing.lastRequestAt = new Date();
  });
  next();
}

export function markAuthenticatedRequest(req) {
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
  const existing = recentRequests.get(clientIp);
  if (existing) existing.authenticated = true;
  if (req.user?.sub) activeSessions.set(req.user.sub, new Date());
}

export function getConnectionStatus() {
  const now = Date.now();
  for (const [ip, request] of recentRequests) {
    if (now - request.lastRequestAt.getTime() > 15 * 60 * 1000) recentRequests.delete(ip);
  }
  for (const [sessionId, lastSeen] of activeSessions) {
    if (now - lastSeen.getTime() > 12 * 60 * 60 * 1000) activeSessions.delete(sessionId);
  }
  return {
    clients: [...recentRequests.values()].map((request) => ({
      ...request,
      connectedAt: request.connectedAt.toISOString(),
      lastRequestAt: request.lastRequestAt.toISOString(),
    })),
    activeApplicationSessions: activeSessions.size,
  };
}

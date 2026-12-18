import { Router } from 'express';
import { config } from '../config.js';
import { prisma } from '../db.js';
import { getConnectionStatus } from '../connection-monitor.js';
import { getLanNetworkInfo, getWindowsNetworkProfile } from '../network.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

export const networkRouter = Router();

networkRouter.get('/status', requireAuth, requireAdmin, async (_req, res, next) => {
  let databaseStatus = 'connected';
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    databaseStatus = 'disconnected';
  }

  try {
    const network = getLanNetworkInfo(config.frontendPort, config.port);
    const profile = await getWindowsNetworkProfile();
    const connections = getConnectionStatus();

    return res.json({
      hostingStatus: 'running',
      databaseStatus,
      hostname: network.hostname,
      adapter: network.adapter,
      ipv4: network.ipv4,
      connectionStatus: network.connectionStatus,
      frontendUrl: network.frontendUrl,
      apiUrl: network.apiUrl,
      frontendPort: network.frontendPort,
      backendPort: network.backendPort,
      activeApplicationSessions: connections.activeApplicationSessions,
      clients: connections.clients,
      windowsNetworkCategory: profile.category,
      securityWarning: profile.warning,
      startStopSupported: false,
    });
  } catch (error) {
    return next(error);
  }
});

import { app } from './app.js';
import { config, validateConfig } from './config.js';
import { prisma } from './db.js';

validateConfig();

const server = app.listen(config.port, config.host, () => {
  console.log(`Arise Farms API listening on http://${config.host}:${config.port}`);
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Cannot start API: port ${config.port} is already in use.`);
  } else if (error.code === 'EACCES') {
    console.error(`Cannot start API: permission denied while binding to ${config.host}:${config.port}.`);
  } else {
    console.error('Cannot start API:', error);
  }
  process.exitCode = 1;
});

async function shutdown(signal) {
  console.log(`${signal} received; closing API`);
  server.close(async (error) => {
    await prisma.$disconnect();
    if (error) {
      console.error('Failed to close API cleanly', error);
      process.exitCode = 1;
    }
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

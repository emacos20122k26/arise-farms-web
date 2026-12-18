import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

dotenv.config({
  path: fileURLToPath(new URL('../.env', import.meta.url)),
});

const isProduction = process.env.NODE_ENV === 'production';

export const config = {
  host: process.env.HOST ?? '0.0.0.0',
  port: Number(process.env.PORT ?? 3000),
  frontendPort: Number(process.env.FRONTEND_PORT ?? 5173),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  frontendOrigins: (process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  trustProxy: Number(process.env.TRUST_PROXY ?? 0),
  sessionSecret: process.env.SESSION_SECRET,
  databaseUrl: process.env.DATABASE_URL,
  piApiKey: process.env.PI_API_KEY,
  piApiBaseUrl: process.env.PI_API_BASE_URL ?? 'https://api.minepi.com/v2',
  piSandbox: process.env.PI_SANDBOX === 'true',
  piPaymentEnabled: process.env.PI_PAYMENT_ENABLED !== 'false',
  resendApiKey: process.env.RESEND_API_KEY,
  newsletterFromEmail: process.env.NEWSLETTER_FROM_EMAIL,
  publicApiUrl: process.env.PUBLIC_API_URL ?? 'http://localhost:3000',
  isProduction,
};

export function validateConfig() {
  const missing = [];
  if (!config.databaseUrl) missing.push('DATABASE_URL');
  if (!config.sessionSecret || config.sessionSecret.length < 32) {
    missing.push('SESSION_SECRET (at least 32 characters)');
  }
  if (missing.length) {
    throw new Error(`Missing or invalid server configuration: ${missing.join(', ')}`);
  }
}

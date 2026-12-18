import { config } from './config.js';

export async function sendEmail({ to, subject, html, text }) {
  if (!config.resendApiKey || !config.newsletterFromEmail) {
    const error = new Error('Email delivery is not configured on this server');
    error.status = 503;
    throw error;
  }

  let response;
  try {
    response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: config.newsletterFromEmail,
        to: [to],
        subject,
        html,
        text,
      }),
      signal: AbortSignal.timeout(10000),
    });
  } catch (cause) {
    const error = new Error('Email service is unavailable', { cause });
    error.status = 502;
    throw error;
  }

  if (!response.ok) {
    const error = new Error('Email delivery failed');
    error.status = 502;
    throw error;
  }
}

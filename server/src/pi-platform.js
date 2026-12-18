import { config } from './config.js';

export async function piRequest(path, { method = 'GET', body, accessToken } = {}) {
  if (!config.piApiKey) {
    const error = new Error('Pi payments are not configured on this server');
    error.status = 503;
    throw error;
  }

  const headers = { Authorization: `Key ${config.piApiKey}` };
  if (accessToken) headers['Pi-Access-Token'] = accessToken;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(`${config.piApiBaseUrl}${path}`, {
      method,
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(10000),
    });
  } catch (cause) {
    const error = new Error('Pi Platform API is unavailable', { cause });
    error.status = 502;
    throw error;
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(`Pi Platform API request failed (${response.status})`);
    error.status = 502;
    throw error;
  }
  return data;
}

export async function verifyPiAccessToken(accessToken) {
  let response;
  try {
    response = await fetch(`${config.piApiBaseUrl}/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(10000),
    });
  } catch (cause) {
    const error = new Error('Pi authentication service is unavailable', { cause });
    error.status = 502;
    throw error;
  }

  if (!response.ok) {
    const error = new Error('Pi authentication could not be verified');
    error.status = 401;
    throw error;
  }
  const user = await response.json();
  if (!user?.uid) {
    const error = new Error('Pi authentication response was invalid');
    error.status = 502;
    throw error;
  }
  return user;
}

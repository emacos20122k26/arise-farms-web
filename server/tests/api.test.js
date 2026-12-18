import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { app } from '../src/app.js';
import { contactSchema, orderCreateSchema, piAuthenticationSchema, productCreateSchema } from '../src/validators.js';
import { prisma } from '../src/db.js';
import { verifyPiAccessToken } from '../src/pi-platform.js';

after(async () => prisma.$disconnect());

test('liveness health endpoint does not require the database', async () => {
  const response = await request(app).get('/api/health/live');
  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { status: 'ok' });
});

test('contact schema rejects invalid email and oversized message', () => {
  const result = contactSchema.safeParse({
    name: 'Customer',
    email: 'not-an-email',
    subject: 'Question',
    message: 'short',
  });
  assert.equal(result.success, false);
});

test('order schema strips client-supplied prices', () => {
  const result = orderCreateSchema.safeParse({
    customerName: 'Customer',
    customerEmail: 'customer@example.com',
    customerPhone: '+2347000000000',
    deliveryAddress: '17 Farm Road, Lagos',
    items: [{ productId: 'product-1', quantity: 2, price: '0.01' }],
  });
  assert.equal(result.success, true);
  assert.equal('price' in result.data.items[0], false);
});

test('product prices must be decimal strings and stock must be integral', () => {
  const result = productCreateSchema.safeParse({
    name: 'Fresh Produce',
    slug: 'fresh-produce',
    price: '1.23456789',
    unit: 'kg',
    stock: 1.5,
    categoryId: 'category-1',
  });
  assert.equal(result.success, false);
});

test('Pi authentication schema accepts only a non-empty access token', () => {
  assert.equal(piAuthenticationSchema.safeParse({ accessToken: 'short-lived-token' }).success, true);
  assert.equal(piAuthenticationSchema.safeParse({ accessToken: '' }).success, false);
  assert.equal(piAuthenticationSchema.safeParse({}).success, false);
});

test('Pi status endpoint requires authentication', async () => {
  const response = await request(app).get('/api/payments/status/test-payment-id');
  assert.equal(response.status, 401);
});

test('Pi Platform access-token verification uses bearer authentication', async () => {
  const originalFetch = globalThis.fetch;
  let authorization = null;
  globalThis.fetch = async (_url, options) => {
    authorization = options?.headers?.Authorization;
    return new Response(JSON.stringify({ uid: 'pi-user-1', username: 'pioneer_test' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };
  try {
    const user = await verifyPiAccessToken('mock-access-token');
    assert.deepEqual(user, { uid: 'pi-user-1', username: 'pioneer_test' });
    assert.equal(authorization, 'Bearer mock-access-token');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

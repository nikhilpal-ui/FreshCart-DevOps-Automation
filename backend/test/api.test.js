import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { app } from '../src/app.js';

test('GET /api/products returns a JSON response (requires database)', async () => {
  // This integration test is enabled when DATABASE_URL points to a running seeded DB.
  if (!process.env.DATABASE_URL) return;
  const response = await request(app).get('/api/products');
  assert.equal(response.status, 200);
  assert.ok(Array.isArray(response.body));
});

test('POST /api/orders rejects missing customer details', async () => {
  const response = await request(app).post('/api/orders').send({ items: [] });
  assert.equal(response.status, 400);
  assert.match(response.body.error, /Provide customerName/);
});

test('POST /api/orders rejects malformed quantities', async () => {
  const response = await request(app).post('/api/orders').send({
    customerName: 'Aarav', customerEmail: 'aarav@example.com',
    items: [{ productId: 1, quantity: 0 }]
  });
  assert.equal(response.status, 400);
});

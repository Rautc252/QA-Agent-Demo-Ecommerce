const request = require('supertest');
const app = require('../src/app');
const { resetStore } = require('../src/store');

const account = { name: 'Cart Tester', email: 'cart@example.test', password: 'cart-pass-123' };
const address = { fullName: 'Demo Recipient', line1: '10 Example Street', city: 'Sampleville', postalCode: '12345', countryCode: 'US' };

async function authenticatedToken() {
  await request(app).post('/api/auth/register').send(account).expect(201);
  const response = await request(app).post('/api/auth/login').send({ email: account.email, password: account.password }).expect(200);
  return response.body.token;
}

beforeEach(() => resetStore());

describe('cart API', () => {
  test('requires authentication', async () => {
    const response = await request(app).get('/api/cart').expect(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });

  test('adds, increments, and totals items using integer cents', async () => {
    const token = await authenticatedToken();
    const added = await request(app).post('/api/cart/items').set('Authorization', `Bearer ${token}`).send({ productId: 'p-201' }).expect(201);
    expect(added.body.items[0].quantity).toBe(1);
    const incremented = await request(app).post('/api/cart/items').set('Authorization', `Bearer ${token}`).send({ productId: 'p-201', quantity: 2 }).expect(201);
    expect(incremented.body.itemCount).toBe(3);
    expect(incremented.body.subtotalCents).toBe(3897);
  });

  test.each([0, -1, 1.5, 11, '2'])('rejects invalid add quantity %p', async (quantity) => {
    const token = await authenticatedToken();
    const response = await request(app).post('/api/cart/items').set('Authorization', `Bearer ${token}`).send({ productId: 'p-100', quantity }).expect(400);
    expect(response.body.error.code).toBe('INVALID_QUANTITY');
  });

  test('accepts the per-item maximum and prevents cumulative quantity above it', async () => {
    const token = await authenticatedToken();
    await request(app).post('/api/cart/items').set('Authorization', `Bearer ${token}`).send({ productId: 'p-100', quantity: 10 }).expect(201);
    const response = await request(app).post('/api/cart/items').set('Authorization', `Bearer ${token}`).send({ productId: 'p-100' }).expect(400);
    expect(response.body.error.code).toBe('QUANTITY_LIMIT_EXCEEDED');
  });

  test('rejects missing and unknown product identifiers', async () => {
    const token = await authenticatedToken();
    await request(app).post('/api/cart/items').set('Authorization', `Bearer ${token}`).send({}).expect(400);
    const response = await request(app).post('/api/cart/items').set('Authorization', `Bearer ${token}`).send({ productId: 'missing' }).expect(404);
    expect(response.body.error.code).toBe('PRODUCT_NOT_FOUND');
  });

  test('updates and removes items, and reports missing cart items', async () => {
    const token = await authenticatedToken();
    const auth = { Authorization: `Bearer ${token}` };
    await request(app).post('/api/cart/items').set(auth).send({ productId: 'p-100', quantity: 2 }).expect(201);
    const updated = await request(app).put('/api/cart/items/p-100').set(auth).send({ quantity: 1 }).expect(200);
    expect(updated.body.itemCount).toBe(1);
    await request(app).delete('/api/cart/items/p-100').set(auth).expect(204);
    await request(app).delete('/api/cart/items/p-100').set(auth).expect(404);
    await request(app).put('/api/cart/items/missing').set(auth).send({ quantity: 1 }).expect(404);
  });
});

describe('checkout API', () => {
  test('requires authentication and a non-empty cart', async () => {
    await request(app).post('/api/checkout').send({ address, paymentMethod: 'demo_card' }).expect(401);
    const token = await authenticatedToken();
    const response = await request(app).post('/api/checkout').set('Authorization', `Bearer ${token}`).send({ address, paymentMethod: 'demo_card' }).expect(400);
    expect(response.body.error.code).toBe('EMPTY_CART');
  });

  test.each([
    [{ ...address, postalCode: '!' }, 'INVALID_ADDRESS'],
    [{ ...address, countryCode: 'USA' }, 'INVALID_ADDRESS'],
    [{ ...address, extra: 'unexpected' }, 'INVALID_ADDRESS'],
  ])('rejects invalid address data', async (invalidAddress, code) => {
    const token = await authenticatedToken();
    await request(app).post('/api/cart/items').set('Authorization', `Bearer ${token}`).send({ productId: 'p-100' }).expect(201);
    const response = await request(app).post('/api/checkout').set('Authorization', `Bearer ${token}`).send({ address: invalidAddress, paymentMethod: 'demo_card' }).expect(400);
    expect(response.body.error.code).toBe(code);
  });

  test('rejects unsupported payment methods', async () => {
    const token = await authenticatedToken();
    await request(app).post('/api/cart/items').set('Authorization', `Bearer ${token}`).send({ productId: 'p-100' }).expect(201);
    const response = await request(app).post('/api/checkout').set('Authorization', `Bearer ${token}`).send({ address, paymentMethod: 'real_card' }).expect(400);
    expect(response.body.error.code).toBe('INVALID_PAYMENT_METHOD');
  });

  test('rejects payment credential fields instead of accepting or retaining them', async () => {
    const token = await authenticatedToken();
    await request(app).post('/api/cart/items').set('Authorization', `Bearer ${token}`).send({ productId: 'p-100' }).expect(201);
    const response = await request(app).post('/api/checkout').set('Authorization', `Bearer ${token}`).send({ address, paymentMethod: 'demo_card', cardNumber: '4111111111111111' }).expect(400);
    expect(response.body.error.code).toBe('INVALID_BODY');
  });

  test('places a simulated demo order and clears the cart without collecting card data', async () => {
    const token = await authenticatedToken();
    const auth = { Authorization: `Bearer ${token}` };
    await request(app).post('/api/cart/items').set(auth).send({ productId: 'p-201', quantity: 2 }).expect(201);
    const checkout = await request(app).post('/api/checkout').set(auth).send({ address, paymentMethod: 'demo_card' }).expect(201);
    expect(checkout.body.order).toMatchObject({ status: 'placed', paymentStatus: 'simulated', subtotalCents: 2598 });
    expect(checkout.body.order).not.toHaveProperty('cardNumber');
    const cart = await request(app).get('/api/cart').set(auth).expect(200);
    expect(cart.body).toMatchObject({ items: [], itemCount: 0, subtotalCents: 0 });
  });

  test('validates checkout payload shape and JSON parsing', async () => {
    const token = await authenticatedToken();
    const malformed = await request(app).post('/api/checkout').set('Authorization', `Bearer ${token}`).set('Content-Type', 'application/json').send('{').expect(400);
    expect(malformed.body.error.code).toBe('INVALID_JSON');
  });
});

describe('API errors', () => {
  test('returns consistent errors for unknown routes and non-JSON request bodies', async () => {
    const missing = await request(app).get('/not-a-route').expect(404);
    expect(missing.body.error.code).toBe('ROUTE_NOT_FOUND');
    const invalid = await request(app).post('/api/auth/register').send('not-json').expect(400);
    expect(invalid.body.error).toHaveProperty('message');
  });
});

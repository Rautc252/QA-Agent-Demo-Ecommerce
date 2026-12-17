const request = require('supertest');
const app = require('../src/app');

describe('products API', () => {
  test('lists the product catalog with a count', async () => {
    const response = await request(app).get('/api/products').expect(200);
    expect(response.body.count).toBeGreaterThan(0);
    expect(response.body.items).toHaveLength(response.body.count);
    expect(response.body.items[0]).toHaveProperty('priceCents');
  });

  test('searches product name, description, and category without case sensitivity', async () => {
    const response = await request(app).get('/api/products?q=BAGS').expect(200);
    expect(response.body.items.map((item) => item.id)).toEqual(['p-100', 'p-101']);
    await request(app).get('/api/products?q=no-such-item').expect(200, { items: [], count: 0 });
  });

  test('allows an empty search and enforces query length', async () => {
    await request(app).get('/api/products?q=%20%20').expect(200);
    const response = await request(app).get(`/api/products?q=${'a'.repeat(101)}`).expect(400);
    expect(response.body.error.code).toBe('INVALID_QUERY');
  });

  test('returns product details and a stable not-found error', async () => {
    const response = await request(app).get('/api/products/p-200').expect(200);
    expect(response.body.product.name).toBe('Desk Lamp');
    const missing = await request(app).get('/api/products/unknown').expect(404);
    expect(missing.body.error.code).toBe('PRODUCT_NOT_FOUND');
  });
});

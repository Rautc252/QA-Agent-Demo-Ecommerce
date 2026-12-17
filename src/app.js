const express = require('express');
const path = require('node:path');
const authRoutes = require('./auth/routes');
const productRoutes = require('./products/routes');
const cartRoutes = require('./cart/routes');
const checkoutRoutes = require('./checkout/routes');
const { HttpError } = require('./http');

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '32kb', strict: true }));

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/checkout', checkoutRoutes);
app.use(express.static(path.join(__dirname, '..', 'public')));

app.use((req, res, next) => next(new HttpError(404, 'ROUTE_NOT_FOUND', 'Route was not found.')));

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const isMalformedJson = error.type === 'entity.parse.failed';
  const status = isMalformedJson ? 400 : (Number.isInteger(error.status) ? error.status : 500);
  const code = isMalformedJson ? 'INVALID_JSON' : (error.code || 'INTERNAL_ERROR');
  const message = isMalformedJson ? 'Request body contains invalid JSON.' : (status === 500 ? 'An unexpected error occurred.' : error.message);
  if (status === 500) console.error(error);
  return res.status(status).json({ error: { code, message } });
});

module.exports = app;

const express = require('express');
const { HttpError } = require('../http');
const { listProducts, findProduct } = require('./catalog');

const router = express.Router();

router.get('/', (req, res, next) => {
  const query = req.query.q === undefined ? '' : req.query.q;
  if (typeof query !== 'string' || query.length > 100) {
    return next(new HttpError(400, 'INVALID_QUERY', 'Search query must be at most 100 characters.'));
  }
  const items = listProducts(query);
  return res.json({ items, count: items.length });
});

router.get('/:productId', (req, res, next) => {
  const product = findProduct(req.params.productId);
  if (!product) return next(new HttpError(404, 'PRODUCT_NOT_FOUND', 'Product was not found.'));
  return res.json({ product });
});

module.exports = router;

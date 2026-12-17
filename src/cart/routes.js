const express = require('express');
const { HttpError, requireObjectBody } = require('../http');
const { requireAuth } = require('../auth/middleware');
const { getCart, addItem, updateItem, removeItem, MAX_QUANTITY_PER_PRODUCT } = require('./service');

const router = express.Router();
router.use(requireAuth);

router.get('/', (req, res) => res.json(getCart(req.auth.userId)));

router.post('/items', (req, res, next) => {
  try {
    const body = requireObjectBody(req);
    if (Object.keys(body).some((field) => !['productId', 'quantity'].includes(field))) {
      throw new HttpError(400, 'INVALID_BODY', 'Request body contains unsupported fields.');
    }
    if (typeof body.productId !== 'string' || !body.productId.trim()) {
      throw new HttpError(400, 'INVALID_PRODUCT_ID', 'productId is required.');
    }
    const quantity = body.quantity === undefined ? 1 : body.quantity;
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY_PER_PRODUCT) {
      throw new HttpError(400, 'INVALID_QUANTITY', `quantity must be an integer from 1 to ${MAX_QUANTITY_PER_PRODUCT}.`);
    }
    return res.status(201).json(addItem(req.auth.userId, body.productId.trim(), quantity));
  } catch (error) {
    return next(error);
  }
});

router.put('/items/:productId', (req, res, next) => {
  try {
    const body = requireObjectBody(req);
    if (Object.keys(body).some((field) => field !== 'quantity')) {
      throw new HttpError(400, 'INVALID_BODY', 'Request body contains unsupported fields.');
    }
    if (!Number.isInteger(body.quantity) || body.quantity < 1 || body.quantity > MAX_QUANTITY_PER_PRODUCT) {
      throw new HttpError(400, 'INVALID_QUANTITY', `quantity must be an integer from 1 to ${MAX_QUANTITY_PER_PRODUCT}.`);
    }
    return res.json(updateItem(req.auth.userId, req.params.productId, body.quantity));
  } catch (error) {
    return next(error);
  }
});

router.delete('/items/:productId', (req, res, next) => {
  try {
    removeItem(req.auth.userId, req.params.productId);
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
});

module.exports = router;

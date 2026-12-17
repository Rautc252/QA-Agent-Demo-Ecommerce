const express = require('express');
const { randomUUID } = require('node:crypto');
const { HttpError, asyncHandler, requireObjectBody } = require('../http');
const { state } = require('../store');
const { requireAuth } = require('../auth/middleware');
const { getCart, clearCart } = require('../cart/service');
const { validateCheckout } = require('./validation');

const router = express.Router();

router.post('/', requireAuth, asyncHandler(async (req, res) => {
  const body = requireObjectBody(req);
  const { address, paymentMethod } = validateCheckout(body);
  const cart = getCart(req.auth.userId);
  if (!cart.items.length) throw new HttpError(400, 'EMPTY_CART', 'Add at least one product before checkout.');

  const order = {
    id: randomUUID(),
    status: 'placed',
    items: cart.items,
    subtotalCents: cart.subtotalCents,
    address,
    paymentMethod,
    paymentStatus: paymentMethod === 'demo_card' ? 'simulated' : 'pending_on_delivery',
    createdAt: new Date().toISOString(),
  };
  state.orders.set(order.id, order);
  clearCart(req.auth.userId);
  return res.status(201).json({ order });
}));

module.exports = router;

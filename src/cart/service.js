const { state } = require('../store');
const { findProduct } = require('../products/catalog');
const { HttpError } = require('../http');

const MAX_QUANTITY_PER_PRODUCT = 10;

function getCartMap(userId) {
  if (!state.carts.has(userId)) state.carts.set(userId, new Map());
  return state.carts.get(userId);
}

function getCart(userId) {
  const cart = getCartMap(userId);
  const items = [...cart.entries()].map(([productId, quantity]) => {
    const product = findProduct(productId);
    return { product, quantity, lineTotalCents: product.priceCents * quantity };
  });
  return {
    items,
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotalCents: items.reduce((sum, item) => sum + item.lineTotalCents, 0),
  };
}

function addItem(userId, productId, quantity) {
  const product = findProduct(productId);
  if (!product) throw new HttpError(404, 'PRODUCT_NOT_FOUND', 'Product was not found.');
  const cart = getCartMap(userId);
  const nextQuantity = (cart.get(productId) || 0) + quantity;
  if (nextQuantity > MAX_QUANTITY_PER_PRODUCT) {
    throw new HttpError(400, 'QUANTITY_LIMIT_EXCEEDED', `A cart can contain at most ${MAX_QUANTITY_PER_PRODUCT} of one product.`);
  }
  cart.set(productId, nextQuantity);
  return getCart(userId);
}

function updateItem(userId, productId, quantity) {
  const cart = getCartMap(userId);
  if (!cart.has(productId)) throw new HttpError(404, 'CART_ITEM_NOT_FOUND', 'Cart item was not found.');
  if (quantity === 0) cart.delete(productId);
  else cart.set(productId, quantity);
  return getCart(userId);
}

function removeItem(userId, productId) {
  const cart = getCartMap(userId);
  if (!cart.has(productId)) throw new HttpError(404, 'CART_ITEM_NOT_FOUND', 'Cart item was not found.');
  cart.delete(productId);
  return getCart(userId);
}

function clearCart(userId) {
  getCartMap(userId).clear();
}

module.exports = { getCart, addItem, updateItem, removeItem, clearCart, MAX_QUANTITY_PER_PRODUCT };

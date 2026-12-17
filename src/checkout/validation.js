const { HttpError } = require('../http');

const ADDRESS_FIELDS = ['fullName', 'line1', 'city', 'postalCode', 'countryCode'];
const PAYMENT_METHODS = new Set(['demo_card', 'cash_on_delivery']);

function validateCheckout(body) {
  if (Object.keys(body).some((field) => !['address', 'paymentMethod'].includes(field))) {
    throw new HttpError(400, 'INVALID_BODY', 'Checkout body contains unsupported fields.');
  }
  if (!body.address || typeof body.address !== 'object' || Array.isArray(body.address)) {
    throw new HttpError(400, 'INVALID_ADDRESS', 'address must be an object.');
  }
  const address = body.address;
  const extraAddressFields = Object.keys(address).filter((field) => !ADDRESS_FIELDS.includes(field));
  if (extraAddressFields.length) {
    throw new HttpError(400, 'INVALID_ADDRESS', 'address contains unsupported fields.');
  }
  for (const field of ADDRESS_FIELDS) {
    if (typeof address[field] !== 'string' || !address[field].trim()) {
      throw new HttpError(400, 'INVALID_ADDRESS', `${field} is required.`);
    }
  }
  if (address.fullName.trim().length > 100 || address.line1.trim().length > 120 || address.city.trim().length > 80) {
    throw new HttpError(400, 'INVALID_ADDRESS', 'Address fields exceed the supported length.');
  }
  if (!/^[A-Za-z0-9][A-Za-z0-9 -]{1,15}$/.test(address.postalCode.trim())) {
    throw new HttpError(400, 'INVALID_ADDRESS', 'postalCode must contain 2 to 16 letters, numbers, spaces, or hyphens.');
  }
  if (!/^[A-Za-z]{2}$/.test(address.countryCode.trim())) {
    throw new HttpError(400, 'INVALID_ADDRESS', 'countryCode must be a two-letter code.');
  }
  if (typeof body.paymentMethod !== 'string' || !PAYMENT_METHODS.has(body.paymentMethod)) {
    throw new HttpError(400, 'INVALID_PAYMENT_METHOD', 'paymentMethod must be demo_card or cash_on_delivery.');
  }
  return {
    address: Object.fromEntries(ADDRESS_FIELDS.map((field) => [field, address[field].trim()])),
    paymentMethod: body.paymentMethod,
  };
}

module.exports = { validateCheckout };

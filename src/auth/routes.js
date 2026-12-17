const express = require('express');
const { HttpError, asyncHandler, requireObjectBody } = require('../http');
const { state } = require('../store');
const { register, login } = require('./service');
const { requireAuth } = require('./middleware');

const router = express.Router();
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateCredentials(body, { includeName = false } = {}) {
  const allowedFields = includeName ? ['name', 'email', 'password'] : ['email', 'password'];
  if (Object.keys(body).some((field) => !allowedFields.includes(field))) {
    throw new HttpError(400, 'INVALID_BODY', 'Request body contains unsupported fields.');
  }
  const { name, email, password } = body;
  if (includeName && (typeof name !== 'string' || !name.trim() || name.trim().length > 80)) {
    throw new HttpError(400, 'INVALID_NAME', 'Name must contain 1 to 80 characters.');
  }
  if (typeof email !== 'string' || email.length > 254 || !EMAIL_PATTERN.test(email.trim())) {
    throw new HttpError(400, 'INVALID_EMAIL', 'A valid email address is required.');
  }
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    throw new HttpError(400, 'INVALID_PASSWORD', 'Password must contain 8 to 128 characters.');
  }
}

router.post('/register', asyncHandler(async (req, res) => {
  const body = requireObjectBody(req);
  validateCredentials(body, { includeName: true });
  const user = await register(body);
  if (!user) throw new HttpError(409, 'EMAIL_IN_USE', 'An account with this email already exists.');
  return res.set('Cache-Control', 'no-store').status(201).json({ user });
}));

router.post('/login', asyncHandler(async (req, res) => {
  const body = requireObjectBody(req);
  validateCredentials(body);
  const session = await login(body.email, body.password);
  if (!session) throw new HttpError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
  return res.set('Cache-Control', 'no-store').json(session);
}));

router.post('/logout', requireAuth, (req, res) => {
  state.sessions.delete(req.auth.tokenHash);
  return res.status(204).end();
});

module.exports = router;

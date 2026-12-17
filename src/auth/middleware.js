const { HttpError } = require('../http');
const { state } = require('../store');
const { digestToken } = require('./service');

function requireAuth(req, res, next) {
  const authorization = req.get('authorization') || '';
  const match = authorization.match(/^Bearer\s+([a-f0-9]{64})$/i);
  if (!match) return next(new HttpError(401, 'UNAUTHORIZED', 'A valid bearer token is required.'));

  const tokenHash = digestToken(match[1]);
  const userId = state.sessions.get(tokenHash);
  if (!userId) return next(new HttpError(401, 'UNAUTHORIZED', 'A valid bearer token is required.'));
  req.auth = { userId, tokenHash };
  return next();
}

module.exports = { requireAuth };

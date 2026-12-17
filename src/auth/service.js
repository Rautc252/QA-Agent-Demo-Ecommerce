const { randomBytes, randomUUID, scrypt: scryptCallback, timingSafeEqual, createHash } = require('node:crypto');
const { promisify } = require('node:util');
const { state } = require('../store');

const scrypt = promisify(scryptCallback);
const PASSWORD_BYTES = 64;
const DUMMY_SALT = 'demo-login-timing-salt';

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email };
}

async function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  const derived = await scrypt(password, salt, PASSWORD_BYTES);
  return { salt, hash: derived.toString('hex') };
}

async function register({ name, email, password }) {
  const normalizedEmail = normalizeEmail(email);
  if (state.usersByEmail.has(normalizedEmail)) return null;

  const { salt, hash } = await hashPassword(password);
  // Recheck after the asynchronous hash so concurrent duplicate registrations cannot race.
  if (state.usersByEmail.has(normalizedEmail)) return null;
  const user = {
    id: randomUUID(),
    name: name.trim(),
    email: normalizedEmail,
    passwordSalt: salt,
    passwordHash: hash,
  };
  state.users.set(user.id, user);
  state.usersByEmail.set(normalizedEmail, user.id);
  return publicUser(user);
}

async function login(email, password) {
  const userId = state.usersByEmail.get(normalizeEmail(email));
  const user = userId ? state.users.get(userId) : null;
  const { hash } = await hashPassword(password, user ? user.passwordSalt : DUMMY_SALT);
  if (!user) return null;
  const actual = Buffer.from(hash, 'hex');
  const expected = Buffer.from(user.passwordHash, 'hex');
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;

  const token = randomBytes(32).toString('hex');
  const tokenHash = createHash('sha256').update(token).digest('hex');
  state.sessions.set(tokenHash, user.id);
  return { token, user: publicUser(user) };
}

function digestToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

module.exports = { register, login, publicUser, digestToken };

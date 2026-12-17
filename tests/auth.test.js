const request = require('supertest');
const app = require('../src/app');
const { resetStore, state } = require('../src/store');

const account = { name: 'Demo User', email: 'demo@example.test', password: 'demo-pass-123' };

beforeEach(() => resetStore());

describe('authentication API', () => {
  test('registers an account and returns no password material', async () => {
    const response = await request(app).post('/api/auth/register').send(account).expect(201);
    expect(response.body.user).toMatchObject({ name: account.name, email: account.email });
    expect(response.body.user).not.toHaveProperty('password');
    expect(response.body.user).not.toHaveProperty('passwordHash');
    expect([...state.users.values()][0].passwordHash).not.toBe(account.password);
  });

  test('normalizes email and rejects duplicate accounts', async () => {
    await request(app).post('/api/auth/register').send(account).expect(201);
    const response = await request(app).post('/api/auth/register').send({ ...account, email: ' DEMO@example.test ' }).expect(409);
    expect(response.body.error.code).toBe('EMAIL_IN_USE');
  });

  test.each([
    [{ ...account, name: '   ' }, 'INVALID_NAME'],
    [{ ...account, email: 'not-an-email' }, 'INVALID_EMAIL'],
    [{ ...account, password: 'short' }, 'INVALID_PASSWORD'],
    [{ ...account, password: 'p'.repeat(129) }, 'INVALID_PASSWORD'],
    [{ email: account.email, password: account.password }, 'INVALID_NAME'],
    [{ ...account, admin: true }, 'INVALID_BODY'],
  ])('rejects invalid registration data', async (body, code) => {
    const response = await request(app).post('/api/auth/register').send(body).expect(400);
    expect(response.body.error.code).toBe(code);
  });

  test('logs in with valid credentials and logs out the session', async () => {
    await request(app).post('/api/auth/register').send(account).expect(201);
    const login = await request(app).post('/api/auth/login').send({ email: account.email, password: account.password }).expect(200);
    expect(login.body.token).toMatch(/^[a-f0-9]{64}$/);
    await request(app).post('/api/auth/logout').set('Authorization', `Bearer ${login.body.token}`).expect(204);
    await request(app).post('/api/auth/logout').set('Authorization', `Bearer ${login.body.token}`).expect(401);
  });

  test('uses a generic response for unknown account or wrong password', async () => {
    await request(app).post('/api/auth/register').send(account).expect(201);
    const response = await request(app).post('/api/auth/login').send({ email: account.email, password: 'incorrect-123' }).expect(401);
    expect(response.body.error.code).toBe('INVALID_CREDENTIALS');
    await request(app).post('/api/auth/login').send({ email: 'missing@example.test', password: account.password }).expect(401);
  });

  test('requires a valid session token for logout', async () => {
    const response = await request(app).post('/api/auth/logout').expect(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });
});

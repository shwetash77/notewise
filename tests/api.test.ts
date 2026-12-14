import request from 'supertest';
import { createApp } from '../src/app';

// These tests exercise validation and auth guards, which run before any database access,
// so no MongoDB instance is required.
describe('HTTP API (no database)', () => {
  let app: Awaited<ReturnType<typeof createApp>>['app'];
  let stop: () => Promise<void>;

  beforeAll(async () => {
    ({ app, stop } = await createApp());
  });
  afterAll(async () => {
    await stop();
  });

  it('GET /health', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('rejects registration with an invalid email or short password', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: 'nope', password: 'short' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects malformed JSON with 400', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{bad json');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });

  it('protects note routes with 401', async () => {
    for (const [method, url] of [
      ['get', '/api/notes'],
      ['post', '/api/notes'],
      ['post', '/api/ask'],
      ['delete', '/api/notes/abc'],
    ] as const) {
      const res = await request(app)[method](url);
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHENTICATED');
    }
  });

  it('GraphQL: unauthenticated query returns UNAUTHENTICATED', async () => {
    const res = await request(app).post('/graphql').send({ query: '{ notes { id } }' });
    expect(res.body.errors[0].extensions.code).toBe('UNAUTHENTICATED');
  });

  it('GraphQL: invalid mutation input returns BAD_USER_INPUT', async () => {
    const res = await request(app)
      .post('/graphql')
      .send({ query: 'mutation { register(email: "bad", password: "x") { token } }' });
    expect(res.body.errors[0].extensions.code).toBe('BAD_USER_INPUT');
  });
});

import jwt from 'jsonwebtoken';
import { hashPassword, signToken, userIdFromAuthHeader, verifyPassword, verifyToken } from '../src/services/auth';

describe('auth service', () => {
  it('hashes and verifies passwords', async () => {
    const hash = await hashPassword('correct horse');
    expect(hash).not.toBe('correct horse');
    expect(await verifyPassword('correct horse', hash)).toBe(true);
    expect(await verifyPassword('wrong', hash)).toBe(false);
  });

  it('round-trips a token', () => {
    expect(verifyToken(signToken('user-123'))).toBe('user-123');
  });

  it('rejects garbage, wrong-secret and expired tokens', () => {
    expect(verifyToken('not-a-token')).toBeNull();
    expect(verifyToken(jwt.sign({ sub: 'x' }, 'some-other-secret-value'))).toBeNull();
    expect(verifyToken(jwt.sign({ sub: 'x' }, process.env.JWT_SECRET!, { expiresIn: -10 }))).toBeNull();
  });

  it('parses Bearer headers', () => {
    const token = signToken('u9');
    expect(userIdFromAuthHeader(`Bearer ${token}`)).toBe('u9');
    expect(userIdFromAuthHeader(token)).toBeNull();
    expect(userIdFromAuthHeader(undefined)).toBeNull();
  });
});

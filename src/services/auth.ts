import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config';

export const hashPassword = (password: string) => bcrypt.hash(password, 10);
export const verifyPassword = (password: string, hash: string) => bcrypt.compare(password, hash);

export function signToken(userId: string): string {
  return jwt.sign({ sub: userId }, config.JWT_SECRET, {
    expiresIn: config.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

/** Returns the user id, or null if the token is missing, invalid or expired. */
export function verifyToken(token: string): string | null {
  try {
    const payload = jwt.verify(token, config.JWT_SECRET);
    return typeof payload === 'object' && typeof payload.sub === 'string' ? payload.sub : null;
  } catch {
    return null;
  }
}

export function userIdFromAuthHeader(header: string | undefined): string | null {
  if (!header?.startsWith('Bearer ')) return null;
  return verifyToken(header.slice(7));
}

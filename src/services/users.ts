import { AppError } from '../errors';
import { User } from '../models/User';
import { hashPassword, signToken, verifyPassword } from './auth';

export interface AuthResult {
  token: string;
  user: { id: string; email: string };
}

export async function register(email: string, password: string): Promise<AuthResult> {
  try {
    const user = await User.create({ email, passwordHash: await hashPassword(password) });
    return { token: signToken(String(user._id)), user: { id: String(user._id), email: user.email } };
  } catch (err) {
    if ((err as { code?: number }).code === 11000) {
      throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists');
    }
    throw err;
  }
}

export async function login(email: string, password: string): Promise<AuthResult> {
  const user = await User.findOne({ email: email.toLowerCase() });
  // Same error for unknown email and wrong password, so accounts can't be enumerated.
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }
  return { token: signToken(String(user._id)), user: { id: String(user._id), email: user.email } };
}

export async function getUser(id: string) {
  const user = await User.findById(id).lean();
  if (!user) throw new AppError(401, 'UNAUTHENTICATED', 'User no longer exists');
  return { id: String(user._id), email: user.email };
}

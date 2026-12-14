import { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors';
import { userIdFromAuthHeader } from '../services/auth';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const userId = userIdFromAuthHeader(req.headers.authorization);
  if (!userId) return next(new AppError(401, 'UNAUTHENTICATED', 'Missing or invalid token'));
  req.userId = userId;
  next();
}

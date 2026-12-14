import { Router } from 'express';
import { credentialsSchema } from '../schemas';
import { login, register } from '../services/users';

export const authRouter = Router();

authRouter.post('/register', async (req, res, next) => {
  try {
    const { email, password } = credentialsSchema.parse(req.body);
    res.status(201).json(await register(email, password));
  } catch (err) {
    next(err);
  }
});

authRouter.post('/login', async (req, res, next) => {
  try {
    const { email, password } = credentialsSchema.parse(req.body);
    res.json(await login(email, password));
  } catch (err) {
    next(err);
  }
});

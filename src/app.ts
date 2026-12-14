import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@apollo/server/express4';
import { unwrapResolverError } from '@apollo/server/errors';
import cors from 'cors';
import express, { NextFunction, Request, Response } from 'express';
import { GraphQLFormattedError } from 'graphql';
import helmet from 'helmet';
import multer from 'multer';
import { ZodError } from 'zod';
import { config } from './config';
import { AppError } from './errors';
import { GqlContext, resolvers } from './graphql/resolvers';
import { typeDefs } from './graphql/typeDefs';
import { authRouter } from './routes/auth';
import { notesRouter } from './routes/notes';
import { userIdFromAuthHeader } from './services/auth';

function formatGqlError(formatted: GraphQLFormattedError, error: unknown): GraphQLFormattedError {
  const original = unwrapResolverError(error);
  if (original instanceof AppError) {
    return { message: original.message, extensions: { code: original.code } };
  }
  if (original instanceof ZodError) {
    return {
      message: original.issues.map((i) => `${i.path.join('.') || 'input'}: ${i.message}`).join('; '),
      extensions: { code: 'BAD_USER_INPUT' },
    };
  }
  return formatted;
}

function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', issues: err.issues } });
  }
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: { code: err.code, message: err.message } });
  }
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: { code: 'UPLOAD_ERROR', message: err.message } });
  }
  if ((err as { type?: string }).type === 'entity.parse.failed') {
    return res.status(400).json({ error: { code: 'INVALID_JSON', message: 'Request body is not valid JSON' } });
  }
  console.error(err);
  res.status(500).json({ error: { code: 'INTERNAL', message: 'Something went wrong' } });
}

export async function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api', helmet(), express.json({ limit: '1mb' }));
  app.use('/api/auth', authRouter);
  app.use('/api', notesRouter);

  const apollo = new ApolloServer<GqlContext>({
    typeDefs,
    resolvers,
    formatError: formatGqlError,
    introspection: config.NODE_ENV !== 'production',
  });
  await apollo.start();
  app.use(
    '/graphql',
    express.json({ limit: '1mb' }),
    expressMiddleware(apollo, {
      context: async ({ req }) => ({ userId: userIdFromAuthHeader(req.headers.authorization) }),
    }),
  );

  app.use(errorHandler);
  return { app, stop: () => apollo.stop() };
}

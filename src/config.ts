import 'dotenv/config';
import { z } from 'zod';

const DEV_SECRET = 'dev-only-secret-change-me';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(4000),
  MONGODB_URI: z.string().default('mongodb://127.0.0.1:27017/notewise'),
  JWT_SECRET: z.string().min(16).default(DEV_SECRET),
  JWT_EXPIRES_IN: z.string().default('7d'),
  EMBEDDING_PROVIDER: z.enum(['local', 'remote']).default('local'),
  EMBEDDING_URL: z.string().url().optional(),
  EMBEDDING_TIMEOUT_MS: z.coerce.number().default(10000),
  ANTHROPIC_API_KEY: z.string().optional(),
  ANTHROPIC_MODEL: z.string().default('claude-sonnet-5-5'),
  LLM_TIMEOUT_MS: z.coerce.number().default(20000),
  RAG_TOP_K: z.coerce.number().int().min(1).max(10).default(4),
  RAG_MIN_SCORE: z.coerce.number().default(0.05),
});

// Treat empty-string env vars (e.g. from docker-compose defaults) as unset.
const env = Object.fromEntries(Object.entries(process.env).filter(([, v]) => v !== ''));

export const config = schema.parse(env);

if (config.NODE_ENV === 'production' && config.JWT_SECRET === DEV_SECRET) {
  throw new Error('JWT_SECRET must be set in production');
}
if (config.EMBEDDING_PROVIDER === 'remote' && !config.EMBEDDING_URL) {
  throw new Error('EMBEDDING_URL is required when EMBEDDING_PROVIDER=remote');
}

import { config } from '../config';
import { AppError } from '../errors';

export interface Embedder {
  /** Identifier stored with each vector so different models are never mixed. */
  id: string;
  embed(texts: string[]): Promise<number[][]>;
}

const STOPWORDS = new Set(
  ('a an and are as at be by for from has have how in is it of on or that the this to was what when where which who why will with you your do does did can could should about into than then there their they them these those i we our not no but if so such').split(' '),
);

export function tokenize(text: string): string[] {
  const raw = text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  return raw
    .filter((t) => t.length > 1 && !STOPWORDS.has(t))
    .map((t) => (t.length > 4 ? t.replace(/(ing|ed|es|s)$/, '') : t));
}

function fnv1a(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/**
 * Dependency-free baseline: feature-hashed bag of words, L2-normalised.
 * Lexical only (no synonyms), so use the remote embedder for real semantic search.
 */
export class LocalHashEmbedder implements Embedder {
  readonly id: string;
  constructor(private dim = 256) {
    this.id = `local-hash-${dim}`;
  }

  async embed(texts: string[]): Promise<number[][]> {
    return texts.map((text) => {
      const vec = new Array<number>(this.dim).fill(0);
      for (const token of tokenize(text)) {
        const idx = fnv1a(token) % this.dim;
        const sign = fnv1a('sign:' + token) & 1 ? 1 : -1;
        vec[idx] += sign;
      }
      const norm = Math.sqrt(vec.reduce((s, v) => s + v * v, 0));
      return norm === 0 ? vec : vec.map((v) => v / norm);
    });
  }
}

/**
 * Calls an external embedding service (e.g. your FastAPI semantic-search project).
 * Contract:  POST {url}  body {"texts": string[]}  ->  {"embeddings": number[][]}
 */
export class RemoteEmbedder implements Embedder {
  readonly id: string;
  constructor(
    private url: string,
    private timeoutMs: number,
  ) {
    this.id = `remote:${new URL(url).host}`;
  }

  async embed(texts: string[]): Promise<number[][]> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const res = await fetch(this.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ texts }),
        signal: controller.signal,
      });
      if (!res.ok) throw new AppError(502, 'EMBEDDING_FAILED', `Embedding service returned ${res.status}`);
      const data = (await res.json()) as { embeddings?: number[][] };
      if (!Array.isArray(data.embeddings) || data.embeddings.length !== texts.length) {
        throw new AppError(502, 'EMBEDDING_FAILED', 'Embedding service returned an unexpected payload');
      }
      return data.embeddings;
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw new AppError(502, 'EMBEDDING_FAILED', 'Embedding service unreachable or timed out');
    } finally {
      clearTimeout(timer);
    }
  }
}

let cached: Embedder | undefined;
export function getEmbedder(): Embedder {
  if (!cached) {
    cached =
      config.EMBEDDING_PROVIDER === 'remote' && config.EMBEDDING_URL
        ? new RemoteEmbedder(config.EMBEDDING_URL, config.EMBEDDING_TIMEOUT_MS)
        : new LocalHashEmbedder();
  }
  return cached;
}

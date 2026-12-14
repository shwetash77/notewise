import { LocalHashEmbedder, tokenize } from '../src/services/embeddings';
import { cosine, topK } from '../src/services/vector';

describe('cosine', () => {
  it('is 1 for identical vectors, 0 for orthogonal, 0 for zero or mismatched', () => {
    expect(cosine([1, 2, 3], [1, 2, 3])).toBeCloseTo(1);
    expect(cosine([1, 0], [0, 1])).toBe(0);
    expect(cosine([0, 0], [1, 1])).toBe(0);
    expect(cosine([1], [1, 2])).toBe(0);
  });
});

describe('tokenize', () => {
  it('lowercases, drops stopwords and short tokens', () => {
    expect(tokenize('What IS the Index?')).toEqual(['index']);
  });
});

describe('LocalHashEmbedder', () => {
  const embedder = new LocalHashEmbedder();

  it('produces L2-normalised vectors of fixed size', async () => {
    const [v] = await embedder.embed(['database indexes speed up queries']);
    expect(v).toHaveLength(256);
    expect(Math.sqrt(v.reduce((s, x) => s + x * x, 0))).toBeCloseTo(1);
  });

  it('ranks a related passage above an unrelated one', async () => {
    const [q, related, unrelated] = await embedder.embed([
      'how do database indexes speed up queries',
      'An index lets the database find rows without scanning the whole table, so queries run faster.',
      'Docker packages an application together with its dependencies into a container image.',
    ]);
    expect(cosine(q, related)).toBeGreaterThan(cosine(q, unrelated));
  });

  it('topK returns the best items first, limited to k', async () => {
    const vecs = await embedder.embed(['jwt token auth', 'docker container', 'jwt signing secret']);
    const [q] = await embedder.embed(['jwt auth token']);
    const items = vecs.map((embedding, i) => ({ embedding, id: i }));
    const top = topK(q, items, 2);
    expect(top).toHaveLength(2);
    expect(top[0].id).toBe(0);
    expect(top[0].score).toBeGreaterThanOrEqual(top[1].score);
  });
});

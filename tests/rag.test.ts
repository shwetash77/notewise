import { LocalHashEmbedder } from '../src/services/embeddings';
import { ask, RagDeps, StoredChunk } from '../src/services/rag';

const embedder = new LocalHashEmbedder();

async function makeChunks(): Promise<StoredChunk[]> {
  const texts = [
    ['REST', 'REST APIs expose resources over HTTP using verbs like GET, POST, PUT and DELETE.'],
    ['GraphQL', 'GraphQL lets clients request exactly the fields they need from a single endpoint using a typed schema.'],
    ['Docker', 'Docker packages an application and its dependencies into a portable container image.'],
  ];
  const vecs = await embedder.embed(texts.map(([, t]) => t));
  return texts.map(([noteTitle, text], i) => ({
    noteId: `note${i}`,
    noteTitle,
    index: 0,
    text,
    embedding: vecs[i],
  }));
}

async function deps(overrides: Partial<RagDeps> = {}): Promise<RagDeps> {
  const chunks = await makeChunks();
  return {
    embedder,
    llm: { complete: async () => 'GraphQL uses one endpoint and a typed schema [1].' },
    loadChunks: async ({ embeddingModel }) => {
      expect(embeddingModel).toBe(embedder.id); // retrieval must be scoped to the embedder's model
      return chunks;
    },
    minScore: 0.05,
    ...overrides,
  };
}

const params = { userId: 'u1', topK: 2 };

describe('ask', () => {
  it('retrieves relevant sources and returns the LLM answer', async () => {
    const result = await ask({ ...params, question: 'How does GraphQL use a single endpoint?' }, await deps());
    expect(result.usedFallback).toBe(false);
    expect(result.answer).toContain('GraphQL');
    expect(result.sources[0].noteTitle).toBe('GraphQL');
  });

  it('puts numbered context and the question into the LLM prompt', async () => {
    let seen = '';
    const d = await deps({
      llm: {
        complete: async ({ user }) => {
          seen = user;
          return 'ok';
        },
      },
    });
    await ask({ ...params, question: 'What is a docker container image?' }, d);
    expect(seen).toContain('[1]');
    expect(seen).toContain('Question: What is a docker container image?');
  });

  it('falls back to extractive passages when the LLM throws', async () => {
    const d = await deps({
      llm: {
        complete: async () => {
          throw new Error('boom');
        },
      },
    });
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const result = await ask({ ...params, question: 'What does REST use HTTP verbs for?' }, d);
    expect(result.usedFallback).toBe(true);
    expect(result.answer).toContain('REST');
    expect(result.sources.length).toBeGreaterThan(0);
  });

  it('falls back when no LLM is configured', async () => {
    const result = await ask({ ...params, question: 'Explain docker container images' }, await deps({ llm: null }));
    expect(result.usedFallback).toBe(true);
  });

  it('says nothing was found when no chunk clears the score threshold', async () => {
    const result = await ask({ ...params, question: 'quantum chromodynamics lattice' }, await deps());
    expect(result.sources).toEqual([]);
    expect(result.answer).toMatch(/couldn't find/i);
    expect(result.usedFallback).toBe(false);
  });

  it('handles a user with no chunks', async () => {
    const result = await ask(
      { ...params, question: 'anything at all here' },
      await deps({ loadChunks: async () => [] }),
    );
    expect(result.sources).toEqual([]);
  });
});

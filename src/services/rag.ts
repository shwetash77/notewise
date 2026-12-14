import { Embedder } from './embeddings';
import { LlmClient } from './llm';
import { topK } from './vector';

export interface StoredChunk {
  noteId: string;
  noteTitle: string;
  index: number;
  text: string;
  embedding: number[];
}

export interface Source {
  noteId: string;
  noteTitle: string;
  chunkIndex: number;
  text: string;
  score: number;
}

export interface Answer {
  answer: string;
  sources: Source[];
  /** true when the LLM was unavailable and passages were returned instead of a generated answer */
  usedFallback: boolean;
}

export interface RagDeps {
  embedder: Embedder;
  llm: LlmClient | null;
  loadChunks(args: { userId: string; noteIds?: string[]; embeddingModel: string }): Promise<StoredChunk[]>;
  minScore: number;
}

export interface AskParams {
  userId: string;
  question: string;
  noteIds?: string[];
  topK: number;
}

const SYSTEM_PROMPT = [
  'You are NoteWise, a study assistant.',
  "Answer the student's question using ONLY the numbered context passages provided.",
  "If the answer is not in the context, say you couldn't find it in their notes. Do not guess.",
  'Cite passages inline like [1] or [2]. Keep the answer concise.',
].join(' ');

export function buildPrompt(question: string, sources: Source[]): string {
  const context = sources.map((s, i) => `[${i + 1}] (from "${s.noteTitle}")\n${s.text}`).join('\n\n');
  return `Context:\n${context}\n\nQuestion: ${question}`;
}

export function extractiveFallback(sources: Source[]): string {
  const passages = sources.map((s, i) => `[${i + 1}] ${s.noteTitle}: ${s.text}`).join('\n\n');
  return `The AI answer service is unavailable right now. Here are the most relevant passages from your notes:\n\n${passages}`;
}

export async function ask(params: AskParams, deps: RagDeps): Promise<Answer> {
  const [queryVec] = await deps.embedder.embed([params.question]);
  const chunks = await deps.loadChunks({
    userId: params.userId,
    noteIds: params.noteIds,
    embeddingModel: deps.embedder.id,
  });

  const sources: Source[] = topK(queryVec, chunks, params.topK)
    .filter((c) => c.score >= deps.minScore)
    .map((c) => ({
      noteId: c.noteId,
      noteTitle: c.noteTitle,
      chunkIndex: c.index,
      text: c.text,
      score: Number(c.score.toFixed(4)),
    }));

  if (sources.length === 0) {
    return { answer: "I couldn't find anything relevant to that in your notes.", sources: [], usedFallback: false };
  }

  if (!deps.llm) {
    return { answer: extractiveFallback(sources), sources, usedFallback: true };
  }

  try {
    const answer = await deps.llm.complete({ system: SYSTEM_PROMPT, user: buildPrompt(params.question, sources) });
    return { answer, sources, usedFallback: false };
  } catch (err) {
    console.error('LLM call failed, using extractive fallback:', (err as Error).message);
    return { answer: extractiveFallback(sources), sources, usedFallback: true };
  }
}

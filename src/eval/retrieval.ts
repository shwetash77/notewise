/**
 * Retrieval evaluation: measures how often the right passage appears in the top-k results.
 *
 *   npm run eval                       # built-in sample notes + questions, local embedder
 *   EMBEDDING_PROVIDER=remote EMBEDDING_URL=http://localhost:8000/embed npm run eval
 *   npm run eval -- my-notes.md my-questions.json
 *
 * questions.json: [{ "question": "...", "expect": "phrase that must appear in the correct chunk" }]
 * A hit means a retrieved chunk contains the expected phrase (case-insensitive).
 */
import fs from 'fs';
import path from 'path';
import { getEmbedder } from '../services/embeddings';
import { topK } from '../services/vector';
import { chunkText } from '../utils/chunker';

const K = 3;

async function main() {
  const root = path.resolve(__dirname, '../..');
  const notesPath = process.argv[2] ?? path.join(root, 'eval/sample-notes.md');
  const questionsPath = process.argv[3] ?? path.join(root, 'eval/questions.json');

  const notes = fs.readFileSync(notesPath, 'utf8');
  const questions: Array<{ question: string; expect: string }> = JSON.parse(fs.readFileSync(questionsPath, 'utf8'));

  const embedder = getEmbedder();
  // Chunk per top-level section so each section is retrievable on its own.
  const sections = notes.split(/^# /m).map((s) => s.trim()).filter(Boolean);
  const texts = sections.flatMap((s) => chunkText(s));
  const vectors = await embedder.embed(texts);
  const corpus = texts.map((text, i) => ({ text, embedding: vectors[i] }));

  let hits = 0;
  let top1 = 0;
  let reciprocalSum = 0;
  const misses: string[] = [];

  for (const { question, expect } of questions) {
    const [q] = await embedder.embed([question]);
    const ranked = topK(q, corpus, K);
    const rank = ranked.findIndex((c) => c.text.toLowerCase().includes(expect.toLowerCase()));
    if (rank >= 0) {
      hits++;
      if (rank === 0) top1++;
      reciprocalSum += 1 / (rank + 1);
    } else {
      misses.push(question);
    }
  }

  const n = questions.length;
  console.log(`Embedder: ${embedder.id}   chunks: ${corpus.length}   questions: ${n}`);
  console.log(`Recall@1: ${(top1 / n).toFixed(3)}  (${top1}/${n})`);
  console.log(`Recall@${K}: ${(hits / n).toFixed(3)}  (${hits}/${n})`);
  console.log(`MRR@${K}:    ${(reciprocalSum / n).toFixed(3)}`);
  if (misses.length) console.log('Missed:\n  - ' + misses.join('\n  - '));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

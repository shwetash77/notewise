export interface ChunkOptions {
  /** Target maximum characters per chunk. */
  maxChars?: number;
  /** Characters carried over from the end of the previous chunk, for context continuity. */
  overlap?: number;
}

function hardSplit(text: string, maxChars: number): string[] {
  const sentences = text.split(/(?<=[.!?])\s+/);
  const out: string[] = [];
  let current = '';
  for (const sentence of sentences) {
    if (sentence.length > maxChars) {
      if (current) {
        out.push(current);
        current = '';
      }
      for (let i = 0; i < sentence.length; i += maxChars) {
        out.push(sentence.slice(i, i + maxChars));
      }
    } else if (!current) {
      current = sentence;
    } else if (current.length + 1 + sentence.length <= maxChars) {
      current += ' ' + sentence;
    } else {
      out.push(current);
      current = sentence;
    }
  }
  if (current) out.push(current);
  return out;
}

/**
 * Splits text into chunks on paragraph boundaries, packing paragraphs up to maxChars.
 * Oversized paragraphs are split by sentence, then by hard slice as a last resort.
 * Each chunk after the first starts with a short tail of the previous chunk (overlap).
 */
export function chunkText(text: string, opts: ChunkOptions = {}): string[] {
  const maxChars = opts.maxChars ?? 800;
  const overlap = opts.overlap ?? 100;
  const clean = text.replace(/\r\n/g, '\n').trim();
  if (!clean) return [];

  const paragraphs = clean
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let current = '';

  for (const para of paragraphs) {
    const pieces = para.length > maxChars ? hardSplit(para, maxChars) : [para];
    for (const piece of pieces) {
      if (!current) {
        current = piece;
      } else if (current.length + 2 + piece.length <= maxChars) {
        current += '\n\n' + piece;
      } else {
        chunks.push(current);
        const tail = overlap > 0 ? current.slice(-overlap).trimStart() : '';
        current = tail ? tail + '\n\n' + piece : piece;
      }
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

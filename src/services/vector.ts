export function cosine(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return na === 0 || nb === 0 ? 0 : dot / (Math.sqrt(na) * Math.sqrt(nb));
}

export function topK<T extends { embedding: number[] }>(
  query: number[],
  items: T[],
  k: number,
): Array<T & { score: number }> {
  return items
    .map((item) => ({ ...item, score: cosine(query, item.embedding) }))
    .sort((x, y) => y.score - x.score)
    .slice(0, k);
}

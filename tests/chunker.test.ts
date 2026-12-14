import { chunkText } from '../src/utils/chunker';

describe('chunkText', () => {
  it('returns [] for empty or whitespace input', () => {
    expect(chunkText('')).toEqual([]);
    expect(chunkText('   \n\n  ')).toEqual([]);
  });

  it('keeps short text as a single chunk', () => {
    expect(chunkText('Hello world.')).toEqual(['Hello world.']);
  });

  it('packs paragraphs up to maxChars and splits beyond it', () => {
    const text = ['a'.repeat(60), 'b'.repeat(60), 'c'.repeat(60)].join('\n\n');
    const chunks = chunkText(text, { maxChars: 130, overlap: 0 });
    expect(chunks).toHaveLength(2);
    expect(chunks[0]).toContain('a'.repeat(60));
    expect(chunks[0]).toContain('b'.repeat(60));
    expect(chunks[1]).toBe('c'.repeat(60));
  });

  it('splits an oversized paragraph by sentence', () => {
    const sentence = 'This is a sentence of moderate length. ';
    const chunks = chunkText(sentence.repeat(10), { maxChars: 100, overlap: 0 });
    expect(chunks.length).toBeGreaterThan(1);
    chunks.forEach((c) => expect(c.length).toBeLessThanOrEqual(100));
  });

  it('hard-slices a single sentence longer than maxChars', () => {
    const chunks = chunkText('x'.repeat(250), { maxChars: 100, overlap: 0 });
    expect(chunks.map((c) => c.length)).toEqual([100, 100, 50]);
  });

  it('carries overlap from the previous chunk', () => {
    const text = ['first ' + 'a'.repeat(80), 'second ' + 'b'.repeat(80)].join('\n\n');
    const chunks = chunkText(text, { maxChars: 100, overlap: 20 });
    expect(chunks).toHaveLength(2);
    expect(chunks[1].startsWith('a'.repeat(20))).toBe(true);
  });

  it('normalises Windows line endings', () => {
    expect(chunkText('one\r\n\r\ntwo')).toEqual(['one\n\ntwo']);
  });
});

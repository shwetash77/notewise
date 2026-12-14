import mongoose from 'mongoose';
import { AppError } from '../errors';
import { Chunk } from '../models/Chunk';
import { Note } from '../models/Note';
import { chunkText } from '../utils/chunker';
import { config } from '../config';
import { getEmbedder } from './embeddings';
import { getLlm } from './llm';
import { Answer, ask, StoredChunk } from './rag';

export interface NoteDto {
  id: string;
  title: string;
  chunkCount: number;
  createdAt: string;
  content?: string | null;
}

function toDto(doc: any): NoteDto {
  return {
    id: String(doc._id),
    title: doc.title,
    chunkCount: doc.chunkCount,
    createdAt: new Date(doc.createdAt).toISOString(),
    content: doc.content ?? null,
  };
}

const validId = (id: string) => mongoose.isValidObjectId(id);

export async function createNote(userId: string, title: string, content: string): Promise<NoteDto> {
  const pieces = chunkText(content);
  if (pieces.length === 0) throw new AppError(400, 'EMPTY_CONTENT', 'Note has no text content');

  const embedder = getEmbedder();
  const vectors = await embedder.embed(pieces); // embed first: nothing is written if this fails

  const note = await Note.create({ userId, title, content, chunkCount: pieces.length });
  try {
    await Chunk.insertMany(
      pieces.map((text, i) => ({
        noteId: note._id,
        userId,
        index: i,
        text,
        embedding: vectors[i],
        embeddingModel: embedder.id,
      })),
    );
  } catch (err) {
    await Note.deleteOne({ _id: note._id }); // don't leave a note with no chunks
    throw err;
  }
  return toDto(note);
}

export async function listNotes(userId: string): Promise<NoteDto[]> {
  const docs = await Note.find({ userId }).select('-content').sort({ createdAt: -1 }).lean();
  return docs.map(toDto);
}

export async function getNote(userId: string, id: string): Promise<NoteDto> {
  const doc = validId(id) ? await Note.findOne({ _id: id, userId }).lean() : null;
  if (!doc) throw new AppError(404, 'NOT_FOUND', 'Note not found');
  return toDto(doc);
}

export async function deleteNote(userId: string, id: string): Promise<boolean> {
  const doc = validId(id) ? await Note.findOneAndDelete({ _id: id, userId }) : null;
  if (!doc) throw new AppError(404, 'NOT_FOUND', 'Note not found');
  await Chunk.deleteMany({ noteId: doc._id });
  return true;
}

async function loadChunks(args: {
  userId: string;
  noteIds?: string[];
  embeddingModel: string;
}): Promise<StoredChunk[]> {
  const filter: Record<string, unknown> = { userId: args.userId, embeddingModel: args.embeddingModel };
  if (args.noteIds?.length) filter.noteId = { $in: args.noteIds.filter(validId) };

  const chunks = await Chunk.find(filter).lean();
  const noteDocs = await Note.find({ _id: { $in: [...new Set(chunks.map((c) => String(c.noteId)))] } })
    .select('title')
    .lean();
  const titles = new Map(noteDocs.map((n) => [String(n._id), n.title]));

  return chunks.map((c) => ({
    noteId: String(c.noteId),
    noteTitle: titles.get(String(c.noteId)) ?? 'Untitled',
    index: c.index,
    text: c.text,
    embedding: c.embedding,
  }));
}

export function askQuestion(params: { userId: string; question: string; noteIds?: string[]; topK?: number }): Promise<Answer> {
  return ask(
    { ...params, topK: params.topK ?? config.RAG_TOP_K },
    { embedder: getEmbedder(), llm: getLlm(), loadChunks, minScore: config.RAG_MIN_SCORE },
  );
}

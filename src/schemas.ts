import { z } from 'zod';

export const credentialsSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(128),
});

export const createNoteSchema = z.object({
  title: z.string().trim().min(1).max(200),
  content: z.string().min(1).max(200_000),
});

export const askSchema = z.object({
  question: z.string().trim().min(3).max(1000),
  noteIds: z.array(z.string()).max(50).optional(),
  topK: z.number().int().min(1).max(10).optional(),
});

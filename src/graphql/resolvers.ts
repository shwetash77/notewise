import { GraphQLError } from 'graphql';
import { askSchema, createNoteSchema, credentialsSchema } from '../schemas';
import { askQuestion, createNote, deleteNote, getNote, listNotes } from '../services/notes';
import { getUser, login, register } from '../services/users';

export interface GqlContext {
  userId: string | null;
}

function requireUser(ctx: GqlContext): string {
  if (!ctx.userId) {
    throw new GraphQLError('You must be logged in', { extensions: { code: 'UNAUTHENTICATED' } });
  }
  return ctx.userId;
}

export const resolvers = {
  Query: {
    me: (_: unknown, __: unknown, ctx: GqlContext) => getUser(requireUser(ctx)),
    notes: (_: unknown, __: unknown, ctx: GqlContext) => listNotes(requireUser(ctx)),
    note: (_: unknown, args: { id: string }, ctx: GqlContext) => getNote(requireUser(ctx), args.id),
    askQuestion: (
      _: unknown,
      args: { question: string; noteIds?: string[]; topK?: number },
      ctx: GqlContext,
    ) => {
      const userId = requireUser(ctx);
      const input = askSchema.parse({
        question: args.question,
        noteIds: args.noteIds ?? undefined,
        topK: args.topK ?? undefined,
      });
      return askQuestion({ userId, ...input });
    },
  },
  Mutation: {
    register: (_: unknown, args: { email: string; password: string }) => {
      const { email, password } = credentialsSchema.parse(args);
      return register(email, password);
    },
    login: (_: unknown, args: { email: string; password: string }) => {
      const { email, password } = credentialsSchema.parse(args);
      return login(email, password);
    },
    createNote: (_: unknown, args: { title: string; content: string }, ctx: GqlContext) => {
      const userId = requireUser(ctx);
      const { title, content } = createNoteSchema.parse(args);
      return createNote(userId, title, content);
    },
    deleteNote: (_: unknown, args: { id: string }, ctx: GqlContext) => deleteNote(requireUser(ctx), args.id),
  },
};

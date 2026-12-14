import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { AppError } from '../errors';
import { requireAuth } from '../middleware/auth';
import { askSchema, createNoteSchema } from '../schemas';
import { askQuestion, createNote, deleteNote, getNote, listNotes } from '../services/notes';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === '.txt' || ext === '.md') return cb(null, true);
    cb(new AppError(400, 'UNSUPPORTED_FILE', 'Only .txt and .md files are supported'));
  },
});

export const notesRouter = Router();
notesRouter.use(requireAuth);

notesRouter.post('/notes', async (req, res, next) => {
  try {
    const { title, content } = createNoteSchema.parse(req.body);
    res.status(201).json(await createNote(req.userId!, title, content));
  } catch (err) {
    next(err);
  }
});

notesRouter.post('/notes/upload', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) throw new AppError(400, 'NO_FILE', 'Attach a file in the "file" field');
    const title = (req.body?.title as string | undefined)?.trim() || path.parse(req.file.originalname).name;
    const parsed = createNoteSchema.parse({ title, content: req.file.buffer.toString('utf8') });
    res.status(201).json(await createNote(req.userId!, parsed.title, parsed.content));
  } catch (err) {
    next(err);
  }
});

notesRouter.get('/notes', async (req, res, next) => {
  try {
    res.json(await listNotes(req.userId!));
  } catch (err) {
    next(err);
  }
});

notesRouter.get('/notes/:id', async (req, res, next) => {
  try {
    res.json(await getNote(req.userId!, req.params.id));
  } catch (err) {
    next(err);
  }
});

notesRouter.delete('/notes/:id', async (req, res, next) => {
  try {
    await deleteNote(req.userId!, req.params.id);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

notesRouter.post('/ask', async (req, res, next) => {
  try {
    const input = askSchema.parse(req.body);
    res.json(await askQuestion({ userId: req.userId!, ...input }));
  } catch (err) {
    next(err);
  }
});

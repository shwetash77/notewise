# NoteWise

A RAG-based Q&A API for course notes. Upload your notes, ask a question, and get an answer grounded in your own material, with the source passages that support it.

**Stack:** Node.js · Express · TypeScript · GraphQL (Apollo Server 4) · MongoDB (Mongoose) · JWT auth · Docker · GitHub Actions

## How it works

```
 notes (.txt/.md/JSON)                       question
        │                                       │
   chunk (paragraph-aware, overlap)         embed question
        │                                       │
   embed each chunk ──► MongoDB ◄── load the user's chunks, cosine top-k
                                                │
                              build prompt: numbered context + question
                                                │
                              LLM answers using ONLY the context  ──(fails/no key)──► return top passages instead
                                                │
                                   answer + sources + scores
```

- **REST** (`/api`) and **GraphQL** (`/graphql`) share one service layer, so behaviour is identical on both.
- Every query is scoped to the authenticated user; users can only see and search their own notes.
- Each chunk stores the id of the embedder that produced it, and retrieval only compares vectors from the same model, so you can switch embedders without silently mixing vector spaces.
- If the LLM call fails or no key is set, the API still returns the most relevant passages (`usedFallback: true`).

## Quick start

```bash
cp .env.example .env        # set JWT_SECRET
npm install
docker run -d -p 27017:27017 mongo:7     # or use MongoDB Atlas
npm run dev                  # http://localhost:4000/graphql (Apollo Sandbox)
```

Or everything in Docker: `JWT_SECRET=some-long-random-string docker compose up --build`

| Script | What it does |
|---|---|
| `npm run dev` | Start with auto-reload |
| `npm test` | Unit and API tests (no database needed) |
| `npm run typecheck` | TypeScript check |
| `npm run build && npm start` | Production build |
| `npm run eval` | Retrieval evaluation (Recall@1, Recall@3, MRR) |

## Configuration

| Variable | Default | Notes |
|---|---|---|
| `JWT_SECRET` | dev value | **Required in production** (server refuses to start otherwise) |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/notewise` | |
| `EMBEDDING_PROVIDER` | `local` | `local` = built-in hashing baseline; `remote` = your own service |
| `EMBEDDING_URL` | – | Required when provider is `remote` |
| `ANTHROPIC_API_KEY` | – | Optional. Without it, answers fall back to top passages |
| `ANTHROPIC_MODEL` | `claude-sonnet-5-5` | Any current model id |
| `RAG_TOP_K` / `RAG_MIN_SCORE` | `4` / `0.05` | Passages used per question / minimum cosine score |

### Plugging in real semantic embeddings

The `local` embedder is a feature-hashed bag of words. It is lexical only (no synonyms), good for development and tests. For real semantic search, point NoteWise at an embedding service such as your FastAPI semantic-search project:

```
POST {EMBEDDING_URL}
{ "texts": ["chunk one", "chunk two"] }
→ { "embeddings": [[0.01, ...], [0.02, ...]] }
```

## REST examples

```bash
# register (returns a token)
curl -X POST localhost:4000/api/auth/register -H 'Content-Type: application/json' \
  -d '{"email":"me@example.com","password":"correct-horse-battery"}'

TOKEN=...   # paste the token

# add a note from text
curl -X POST localhost:4000/api/notes -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"title":"GraphQL","content":"GraphQL exposes a single endpoint and a typed schema..."}'

# or upload a file
curl -X POST localhost:4000/api/notes/upload -H "Authorization: Bearer $TOKEN" -F file=@notes.md

# ask
curl -X POST localhost:4000/api/ask -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"question":"How does GraphQL avoid over-fetching?"}'
```

Other routes: `GET /api/notes`, `GET /api/notes/:id`, `DELETE /api/notes/:id`, `POST /api/auth/login`, `GET /health`.

## GraphQL examples

Send the token as `Authorization: Bearer <token>`.

```graphql
mutation { register(email: "me@example.com", password: "correct-horse-battery") { token user { id email } } }

mutation { createNote(title: "GraphQL", content: "GraphQL exposes a single endpoint...") { id chunkCount } }

query {
  askQuestion(question: "How does GraphQL avoid over-fetching?", topK: 3) {
    answer
    usedFallback
    sources { noteTitle chunkIndex score text }
  }
}
```

## Evaluating retrieval

`npm run eval` chunks `eval/sample-notes.md`, embeds it, and checks whether each question in `eval/questions.json` finds a chunk containing the expected phrase in its top results.

> **Read this before quoting numbers.** The bundled sample is a *smoke test*: 8 chunks, and the questions were written with the notes in view, so a perfect Recall@3 there means little. To get a number you can defend, run it on your **own real notes** (20+ pages) with **questions you did not write while looking at the answer** (ideally 30+), using the `remote` embedder:
> `EMBEDDING_PROVIDER=remote EMBEDDING_URL=... npm run eval -- my-notes.md my-questions.json`

## Project layout

```
src/
  app.ts, index.ts          Express + Apollo bootstrap, error handling
  config.ts                 Validated env config (zod)
  routes/                   REST: auth, notes, ask
  graphql/                  typeDefs + resolvers
  services/                 auth, users, notes, embeddings, vector, llm, rag
  models/                   Mongoose: User, Note, Chunk
  utils/chunker.ts          Paragraph-aware chunking with overlap
  eval/retrieval.ts         Recall@k / MRR script
tests/                      Jest + Supertest
```

## Known limitations

- Retrieval loads the user's chunks into memory and scores them in Node. Fine for personal-scale notes; for large corpora, move to MongoDB Atlas Vector Search or pgvector.
- No rate limiting yet (add `express-rate-limit`, especially on `/ask` and auth routes, since `/ask` can call a paid LLM API).
- No refresh tokens; JWTs live 7 days by default.
- Plain-text and Markdown only (no PDF parsing).

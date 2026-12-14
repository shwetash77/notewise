# What's left (handoff checklist)

## Must do before you rely on it
- [ ] **Run it against a real MongoDB** and walk through register → create note → ask (REST and GraphQL). The database code paths (`services/users.ts`, `services/notes.ts`) are written but could not be exercised in the environment this was built in; only the logic above the database is covered by tests.
- [ ] **Build the Docker image** locally (`docker build .`, then `docker compose up`). The Dockerfile and compose file are written but unbuilt.
- [ ] Add a **real `ANTHROPIC_API_KEY`** and confirm the generated answer and citations look right.

## Close the job-posting gaps
- [ ] **Real embeddings:** run your FastAPI semantic-search service (or a sentence-transformers one) and set `EMBEDDING_PROVIDER=remote`.
- [ ] **Real evaluation:** build a labelled set from your own notes (30+ questions) and run `npm run eval`. Put *that* Recall@3 / MRR in the README and on your resume.
- [ ] **AWS deploy:** push the image to ECR and run it on EC2 or App Runner, with MongoDB Atlas (free tier) as the database. Put the live URL in the README.
- [ ] Add a **Docker build + push step** to CI (the workflow currently builds only).
- [ ] Work through this TODO as **GitHub Issues + a Project board** in small sprints. It gives you real evidence for "Agile".

## Nice to have
- [ ] Rate limiting, request logging, `/api/notes/:id/chunks` debug endpoint
- [ ] Integration tests with `mongodb-memory-server` (run locally or in CI, where downloads work)
- [ ] Tiny React + TypeScript frontend (upload, chat, show sources)
- [ ] PDF upload (`pdf-parse`)
- [ ] Atlas Vector Search instead of in-process cosine

## Resume bullets (fill in the real numbers)
- Built NoteWise, a RAG Q&A API with Node.js, Express, TypeScript and MongoDB, exposing both REST and GraphQL (Apollo Server) endpoints with JWT auth.
- Implemented paragraph-aware chunking, embedding-based retrieval and grounded LLM answers with source citations and automatic fallback to retrieved passages when the LLM is unavailable.
- Evaluated retrieval on N hand-labelled questions (Recall@3 = X, MRR = Y); containerised with Docker and automated typecheck/tests/build with GitHub Actions; deployed on AWS.

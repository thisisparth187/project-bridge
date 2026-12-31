# Project Bridge Backend — Milestone 1: CV → Matching

Modular monolith per the Backend ADR: FastAPI + SQLAlchemy + PostgreSQL/pgvector
(SQLite locally), Alembic migrations, Redis+RQ jobs (inline fallback), LangChain
LLM extraction (keyword fallback), OpenAI embeddings (local hashing fallback),
PyMuPDF/python-docx parsing, pytest.

**Core rule:** LLM extraction and vector similarity never decide the score.
Embeddings retrieve candidates; a deterministic weighted-satisfaction engine
(ported from the frontend formula) ranks them, with a traceable explanation
and audit row per run. Canonical skill IDs are the source of truth; every
proficiency carries evidence provenance and a basis; mention-only evidence
is capped at 45.

The demo frontend works without this service (labelled demo mode).

## Run locally (SQLite, no keys, no Redis — everything falls back gracefully)

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate        # Windows; source .venv/bin/activate on Linux/Mac
pip install -r requirements-dev.txt
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

API docs: http://localhost:8000/docs

## Run with PostgreSQL + pgvector + Redis (Docker)

```bash
docker compose up -d          # from repo root: pgvector/pgvector + redis
```

In `backend/.env` set:

```
DATABASE_URL=postgresql://projectbridge:projectbridge@localhost:5432/projectbridge
REDIS_URL=redis://localhost:6379/0
```

Then `cd backend && alembic upgrade head && uvicorn app.main:app --reload`,
and in a second terminal `python -m app.worker` for the RQ worker.
Without `REDIS_URL`, the same idempotent job code runs inline.

## Supabase (Parth runs these — credentials never leave backend/.env)

1. Unpause/create the Supabase project; Database → Extensions → enable `vector`.
2. Project Settings → Database → Connection string → Session pooler URI →
   paste into `backend/.env` as `DATABASE_URL` (replace the password placeholder).
3. `cd backend && alembic upgrade head` — creates pgvector extension (if
   permitted) and all tables; the pre-existing `users` table is preserved.
4. Optional: set `OPENAI_API_KEY` in `backend/.env` for hosted
   text-embedding-3-small embeddings and LangChain LLM extraction.
   Never paste keys in chat or commit `.env`.

## Pipeline

Student `POST /students/me/cv` (PDF/DOCX/TXT, ≤5 MB, deduped by content hash)
→ parse → extract evidence (snippet + span + kind + method) → normalize to
canonical skill IDs → evidence-assessed proficiency → embedding stored with
model + dimensions. Company `POST /projects` with weighted requirements
(weights sum to 100) → `POST /projects/{id}/match` retrieves candidates by
vector similarity, ranks deterministically, stores recommendations +
explanations + audit hash. Company isolation is enforced server-side:
another company's project returns 404.

## Endpoints

- `GET /health`, `GET /skills`, `GET /taxonomy/skills` (skills + relationships)
- `POST /auth/register` (roles: student/company/faculty/industry), `POST /auth/login`, `GET /auth/me`
- `PUT /profiles/me` (headline, availability, external-ingestion consent)
- `POST /students/me/cv`, `GET /students/me/skills`, `GET /students/me/documents`
- `POST /projects`, `GET /projects/mine`, `GET /projects/{id}`
- `POST /projects/{id}/match`, `GET /projects/{id}/recommendations`
- `POST /extract/project-skills`, `POST /extract/student-skills` (legacy demo extraction)
- `POST /external/{github|linkedin_export}/import` — consent-gated stub (Milestone 2)

## Tests

```bash
cd backend
python -m pytest tests -q
```

Covers the full upload→rank pipeline, mention-only cap, idempotency,
company isolation, role guards, requirement validation, PDF/DOCX parsing,
consent gate, availability constraints, and that vector similarity is not
the final score. Tests run offline on SQLite with local providers.

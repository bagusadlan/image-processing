# Image processing (take-home)

Web app: upload an image (JPEG, PNG, WebP, max 20MB), get a `job_id` immediately, poll until the job finishes, then download a processed **WebP** (max 1280px on the longest side, 80% quality).

## Architecture

- **Frontend** ([`frontend/`](frontend)): Vite, React, TypeScript, Tailwind, shadcn-style UI. Polls job status with **exponential backoff** (caps at 8s). In Docker, Nginx serves the SPA and proxies `/api/*` to the API so the browser can call same-origin `/api/...` with an empty `VITE_API_URL`.
- **API** ([`backend/src/index.ts`](backend/src/index.ts)): Hono on Node. Accepts multipart uploads, writes files under `UPLOAD_DIR`, inserts a `pending` row in Postgres, returns `job_id` without waiting.
- **Worker** ([`backend/src/worker.ts`](backend/src/worker.ts)): Separate Node process. Claims `pending` jobs with `FOR UPDATE SKIP LOCKED`, sets `processing`, runs Sharp (resize → WebP), writes to `OUTPUT_DIR`, then `completed` or `failed`. Stale `processing` rows older than `STALE_PROCESSING_MS` are reset to `pending` so a crash mid-job can be retried.
- **Queue**: Postgres table `jobs` (no Redis). Fits the existing Compose Postgres service and keeps the stack small.

```mermaid
flowchart LR
  subgraph client [Browser]
    FE[React app]
  end
  subgraph compose [Docker Compose]
    NG[Nginx]
    API[Hono API]
    WR[Worker]
    PG[(Postgres)]
    VOL[Volume appdata]
  end
  FE --> NG
  NG -->|"/api"| API
  API -->|insert job| PG
  WR -->|claim process| PG
  API --> VOL
  WR --> VOL
```

## Quick start (Docker)

```bash
docker compose up --build
```

- UI: [http://localhost:8080](http://localhost:8080)
- API directly: [http://localhost:3000](http://localhost:3000) (optional)
- Postgres on host port **5434** (for local tools): `postgres://postgres:postgres@localhost:5434/postgres`

Uploads and outputs are stored on the `appdata` volume (`UPLOAD_DIR` / `OUTPUT_DIR` inside containers).

Dockerfiles use `node:20-bookworm` (not `bookworm-slim`) so `npm` can reach the registry reliably over TLS in minimal Debian-based images.

## Local development (no Docker)

1. Start Postgres (or use the `db` service only: `docker compose up db`).
2. **Backend** — from [`backend/`](backend):

   ```bash
   npm install
   export DATABASE_URL=postgres://postgres:postgres@localhost:5434/postgres
   export UPLOAD_DIR=./data/uploads
   export OUTPUT_DIR=./data/output
   npm run dev
   ```

   In another terminal:

   ```bash
   npm run dev:worker
   ```

3. **Frontend** — from [`frontend/`](frontend):

   ```bash
   npm install
   npm run dev
   ```

   Vite proxies `/api` and `/health` to `http://127.0.0.1:3000`.

## Environment variables

| Variable | Description | Default (local) |
|----------|-------------|-----------------|
| `DATABASE_URL` | Postgres connection string | `postgres://postgres:postgres@localhost:5434/postgres` |
| `PORT` | API port | `3000` |
| `UPLOAD_DIR` | Stored uploads | `./data/uploads` (resolved from cwd) |
| `OUTPUT_DIR` | Processed WebP files | `./data/output` |
| `STALE_PROCESSING_MS` | After this, stuck `processing` → `pending` | `300000` (5 min) |
| `WORKER_POLL_MS` | Worker idle sleep between batches | `1000` |
| `VITE_API_URL` | Frontend API origin (empty = relative `/api` in browser) | unset |

## Scripts

| Location | Command | Purpose |
|----------|---------|---------|
| backend | `npm run dev` | API with `tsx watch` |
| backend | `npm run dev:worker` | Worker with `tsx watch` |
| backend | `npm test` | Vitest |
| frontend | `npm run dev` | Vite dev server |

## API

- `POST /api/jobs` — multipart field `file`; returns `{ job_id, status: "pending" }`.
- `GET /api/jobs/:id` — `{ job_id, status, error_message }`.
- `GET /api/jobs/:id/download` — WebP file when `status === completed`.

## Tests

```bash
cd backend && npm test
```

## License

Private / assessment use.

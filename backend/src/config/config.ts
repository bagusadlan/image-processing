import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function envString(name: string, defaultValue: string): string {
  const v = process.env[name];
  return v && v.length > 0 ? v : defaultValue;
}

export const PORT = Number.parseInt(envString("PORT", "3000"), 10);
export const DATABASE_URL = envString(
  "DATABASE_URL",
  "postgres://postgres:postgres@localhost:5434/postgres"
);
export const UPLOAD_DIR = path.resolve(
  process.cwd(),
  envString("UPLOAD_DIR", "data/uploads")
);
export const OUTPUT_DIR = path.resolve(
  process.cwd(),
  envString("OUTPUT_DIR", "data/output")
);
/** SQL migrations live next to `dist/` as `../migrations` from project root in Docker. */
export const MIGRATIONS_DIR = path.resolve(
  process.cwd(),
  envString("MIGRATIONS_PATH", "migrations")
);
export const MAX_FILE_BYTES = 20 * 1024 * 1024;
export const STALE_PROCESSING_MS = Number.parseInt(
  envString("STALE_PROCESSING_MS", "300000"),
  10
);
export const WORKER_POLL_MS = Number.parseInt(
  envString("WORKER_POLL_MS", "1000"),
  10
);

export const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

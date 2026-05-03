import pg from "pg";
import { DATABASE_URL } from "./config.js";
import { runMigrations } from "./migrate.js";

export const pool = new pg.Pool({ connectionString: DATABASE_URL });

export async function initDb(): Promise<void> {
  await runMigrations(pool);
}

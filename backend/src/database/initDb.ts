import { runMigrations } from "./runMigrations.js";
import { pool } from "./pool.js";

export async function initDb(): Promise<void> {
  await runMigrations(pool);
}

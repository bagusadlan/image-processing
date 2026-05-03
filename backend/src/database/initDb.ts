import { runMigrations } from "./runMigrations.js";

export async function initDb(): Promise<void> {
  await runMigrations();
}

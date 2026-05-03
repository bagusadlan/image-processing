import { desc, eq } from "drizzle-orm";
import { db } from "../database/db.js";
import { pool } from "../database/pool.js";
import { jobs, type JobRow } from "../database/schema.js";
import type { JobStatus } from "../types/jobsTypes.js";

export type { JobRow };

export async function insertJob(params: {
  id: string;
  status: JobStatus;
  input_path: string;
  original_filename: string;
}): Promise<void> {
  await db.insert(jobs).values({
    id: params.id,
    status: params.status,
    input_path: params.input_path,
    original_filename: params.original_filename,
    progress: 0,
  });
}

export async function getJobById(id: string): Promise<JobRow | null> {
  const rows = await db.select().from(jobs).where(eq(jobs.id, id)).limit(1);
  return rows[0] ?? null;
}

export interface JobListItem {
  id: string;
  status: string;
  original_filename: string;
  created_at: Date;
  progress: number;
}

export async function listRecentJobs(limit: number): Promise<JobListItem[]> {
  return db
    .select({
      id: jobs.id,
      status: jobs.status,
      original_filename: jobs.original_filename,
      created_at: jobs.created_at,
      progress: jobs.progress,
    })
    .from(jobs)
    .orderBy(desc(jobs.created_at))
    .limit(limit);
}

export async function reclaimStaleJobs(staleMs: number): Promise<number> {
  const res = await pool.query(
    `UPDATE jobs
     SET status = 'pending', progress = 0, updated_at = NOW()
     WHERE status = 'processing'
       AND updated_at < NOW() - ($1::bigint * INTERVAL '1 millisecond')`,
    [staleMs]
  );
  return res.rowCount ?? 0;
}

export async function claimNextJob(): Promise<JobRow | null> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const sel = await client.query<{ id: string }>(
      `SELECT id FROM jobs
       WHERE status = 'pending'
       ORDER BY created_at ASC
       LIMIT 1
       FOR UPDATE SKIP LOCKED`
    );
    const row = sel.rows[0];
    if (!row) {
      await client.query("COMMIT");
      return null;
    }
    await client.query(
      `UPDATE jobs
       SET status = 'processing', progress = 5, updated_at = NOW()
       WHERE id = $1`,
      [row.id]
    );
    const full = await client.query<JobRow>(
      `SELECT id, status, error_message, input_path, output_path, original_filename,
              progress, created_at, updated_at
       FROM jobs WHERE id = $1`,
      [row.id]
    );
    await client.query("COMMIT");
    return full.rows[0] ?? null;
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}

export async function setJobProgress(id: string, progress: number): Promise<void> {
  await db
    .update(jobs)
    .set({
      progress: Math.min(100, Math.max(0, progress)),
      updated_at: new Date(),
    })
    .where(eq(jobs.id, id));
}

export async function markJobCompleted(
  id: string,
  outputPath: string
): Promise<void> {
  await db
    .update(jobs)
    .set({
      status: "completed",
      output_path: outputPath,
      error_message: null,
      progress: 100,
      updated_at: new Date(),
    })
    .where(eq(jobs.id, id));
}

export async function markJobFailed(id: string, message: string): Promise<void> {
  await db
    .update(jobs)
    .set({
      status: "failed",
      error_message: message,
      updated_at: new Date(),
    })
    .where(eq(jobs.id, id));
}

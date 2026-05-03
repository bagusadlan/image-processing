import type { Pool } from "pg";
import type { JobRow, JobStatus } from "./jobTypes.js";

export async function insertJob(
  pool: Pool,
  params: {
    id: string;
    status: JobStatus;
    input_path: string;
    original_filename: string;
  }
): Promise<void> {
  await pool.query(
    `INSERT INTO jobs (id, status, input_path, original_filename)
     VALUES ($1, $2, $3, $4)`,
    [params.id, params.status, params.input_path, params.original_filename]
  );
}

export async function getJobById(
  pool: Pool,
  id: string
): Promise<JobRow | null> {
  const res = await pool.query<JobRow>(
    `SELECT id, status, error_message, input_path, output_path, original_filename,
            created_at, updated_at
     FROM jobs WHERE id = $1`,
    [id]
  );
  return res.rows[0] ?? null;
}

export async function reclaimStaleJobs(
  pool: Pool,
  staleMs: number
): Promise<number> {
  const res = await pool.query(
    `UPDATE jobs
     SET status = 'pending', updated_at = NOW()
     WHERE status = 'processing'
       AND updated_at < NOW() - ($1::bigint * INTERVAL '1 millisecond')`,
    [staleMs]
  );
  return res.rowCount ?? 0;
}

export async function claimNextJob(pool: Pool): Promise<JobRow | null> {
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
      `UPDATE jobs SET status = 'processing', updated_at = NOW() WHERE id = $1`,
      [row.id]
    );
    const full = await client.query<JobRow>(
      `SELECT id, status, error_message, input_path, output_path, original_filename,
              created_at, updated_at FROM jobs WHERE id = $1`,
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

export async function markJobCompleted(
  pool: Pool,
  id: string,
  outputPath: string
): Promise<void> {
  await pool.query(
    `UPDATE jobs
     SET status = 'completed', output_path = $2, error_message = NULL, updated_at = NOW()
     WHERE id = $1`,
    [id, outputPath]
  );
}

export async function markJobFailed(
  pool: Pool,
  id: string,
  message: string
): Promise<void> {
  await pool.query(
    `UPDATE jobs SET status = 'failed', error_message = $2, updated_at = NOW() WHERE id = $1`,
    [id, message]
  );
}

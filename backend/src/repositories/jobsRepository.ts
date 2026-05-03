import { and, asc, desc, eq, lt, sql } from "drizzle-orm";
import { db } from "../database/db.js";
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
  const staleThreshold = sql`NOW() - (${staleMs}::bigint * INTERVAL '1 millisecond')`;
  const updated = await db
    .update(jobs)
    .set({
      status: "pending",
      progress: 0,
      updated_at: new Date(),
    })
    .where(and(eq(jobs.status, "processing"), lt(jobs.updated_at, staleThreshold)))
    .returning({ id: jobs.id });
  return updated.length;
}

export async function claimNextJob(): Promise<JobRow | null> {
  return db.transaction(async (tx) => {
    const picked = await tx
      .select({ id: jobs.id })
      .from(jobs)
      .where(eq(jobs.status, "pending"))
      .orderBy(asc(jobs.created_at))
      .limit(1)
      .for("update", { skipLocked: true });

    const row = picked[0];
    if (!row) return null;

    await tx
      .update(jobs)
      .set({
        status: "processing",
        progress: 5,
        updated_at: new Date(),
      })
      .where(eq(jobs.id, row.id));

    const full = await tx.select().from(jobs).where(eq(jobs.id, row.id)).limit(1);
    return full[0] ?? null;
  });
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

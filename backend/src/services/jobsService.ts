import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type {
  CreateJobResultDto,
  JobDetailDto,
  JobSummaryDto,
} from "../dto/jobsDto.js";
import {
  ALLOWED_MIME,
  MAX_FILE_BYTES,
  UPLOAD_DIR,
} from "../config/config.js";
import { AppError } from "../lib/appError.js";
import {
  getJobById,
  insertJob,
  listRecentJobs,
  type JobListItem,
} from "../repositories/jobsRepository.js";

function extensionForMime(mime: string): string {
  switch (mime) {
    case "image/jpeg":
      return ".jpg";
    case "image/png":
      return ".png";
    case "image/webp":
      return ".webp";
    default:
      return ".bin";
  }
}

export function parseListLimit(raw: string | undefined): number {
  const n = Number.parseInt(raw ?? "50", 10);
  const fallback = Number.isFinite(n) ? n : 50;
  return Math.min(100, Math.max(1, fallback));
}

export async function listJobSummaries(limit: number): Promise<JobSummaryDto[]> {
  const rows = await listRecentJobs(limit);
  return rows.map(mapListItemToSummary);
}

function mapListItemToSummary(j: JobListItem): JobSummaryDto {
  return {
    job_id: j.id,
    status: j.status,
    original_filename: j.original_filename,
    created_at: j.created_at.toISOString(),
    progress: j.progress,
  };
}

export async function createJobFromUpload(file: File): Promise<CreateJobResultDto> {
  if (file.size > MAX_FILE_BYTES) {
    throw new AppError(
      `File exceeds maximum size of ${MAX_FILE_BYTES} bytes`,
      413
    );
  }
  const type = file.type || "";
  if (!ALLOWED_MIME.has(type)) {
    throw new AppError(
      "Unsupported image type. Allowed: JPEG, PNG, WebP (image/jpeg, image/png, image/webp).",
      415
    );
  }

  const id = randomUUID();
  const ext = extensionForMime(type);
  const inputFilename = `${id}${ext}`;
  const inputPath = path.join(UPLOAD_DIR, inputFilename);

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const buf = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(inputPath, buf);

  await insertJob({
    id,
    status: "pending",
    input_path: inputPath,
    original_filename: file.name || inputFilename,
  });

  return { job_id: id, status: "pending" };
}

export async function getJobDetail(id: string): Promise<JobDetailDto | null> {
  const job = await getJobById(id);
  if (!job) return null;
  return {
    job_id: job.id,
    status: job.status,
    error_message: job.error_message,
    progress: job.progress,
  };
}

export async function getCompletedJobFile(
  id: string
): Promise<{ body: Buffer; filename: string }> {
  const job = await getJobById(id);
  if (!job) {
    throw new AppError("Job not found", 404);
  }
  if (job.status !== "completed" || !job.output_path) {
    throw new AppError(
      "Job is not completed or output is not available",
      409
    );
  }
  try {
    const stat = await fs.stat(job.output_path);
    if (!stat.isFile()) {
      throw new AppError("Output file missing", 404);
    }
  } catch (e) {
    if (e instanceof AppError) throw e;
    throw new AppError("Output file missing", 404);
  }

  const bytes = await fs.readFile(job.output_path);
  const name =
    path.basename(job.original_filename, path.extname(job.original_filename)) +
    ".webp";
  return { body: bytes, filename: name };
}

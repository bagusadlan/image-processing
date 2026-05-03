const API_BASE = import.meta.env.VITE_API_URL ?? "";

export type JobStatus = "pending" | "processing" | "completed" | "failed";

export interface JobStatusResponse {
  job_id: string;
  status: JobStatus;
  error_message: string | null;
}

export interface UploadResponse {
  job_id: string;
  status: "pending";
}

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export const MAX_BYTES = 20 * 1024 * 1024;

export function validateFile(file: File): string | null {
  if (!ALLOWED_TYPES.has(file.type)) {
    return "Please choose a JPEG, PNG, or WebP image.";
  }
  if (file.size > MAX_BYTES) {
    return "File must be 20MB or smaller.";
  }
  return null;
}

export async function uploadImage(file: File): Promise<UploadResponse> {
  const body = new FormData();
  body.append("file", file);
  const res = await fetch(`${API_BASE}/api/jobs`, {
    method: "POST",
    body,
  });
  const data: unknown = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err =
      typeof data === "object" && data && "error" in data
        ? String((data as { error: unknown }).error)
        : res.statusText;
    throw new Error(err || `Upload failed (${res.status})`);
  }
  return data as UploadResponse;
}

export async function fetchJobStatus(jobId: string): Promise<JobStatusResponse> {
  const res = await fetch(`${API_BASE}/api/jobs/${jobId}`);
  const data: unknown = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err =
      typeof data === "object" && data && "error" in data
        ? String((data as { error: unknown }).error)
        : res.statusText;
    throw new Error(err || `Status failed (${res.status})`);
  }
  return data as JobStatusResponse;
}

export function downloadUrlForJob(jobId: string): string {
  return `${API_BASE}/api/jobs/${jobId}/download`;
}

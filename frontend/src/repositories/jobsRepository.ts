import { api } from "@/api";
import type { ApiSuccess } from "@/types/api";
import type {
  JobHistoryEntry,
  JobStatusResponse,
  UploadResponse,
} from "@/types/job";

function unwrap<T>(res: { data: ApiSuccess<T> }): T {
  return res.data.data;
}

export async function fetchJobStatus(
  jobId: string
): Promise<JobStatusResponse> {
  const res = await api.get<ApiSuccess<JobStatusResponse>>(`/api/jobs/${jobId}`);
  return unwrap(res);
}

export async function fetchJobList(limit: number): Promise<JobHistoryEntry[]> {
  const res = await api.get<ApiSuccess<JobHistoryEntry[]>>(`/api/jobs`, {
    params: { limit },
  });
  return unwrap(res);
}

export async function uploadImage(file: File): Promise<UploadResponse> {
  const body = new FormData();
  body.append("file", file);
  const res = await api.post<ApiSuccess<UploadResponse>>("/api/jobs", body);
  return unwrap(res);
}

export function getDownloadUrl(jobId: string): string {
  const base = api.defaults.baseURL ?? "";
  const path = `/api/jobs/${jobId}/download`;
  if (!base) return path;
  return `${base.replace(/\/$/, "")}${path}`;
}

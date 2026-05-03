export type JobStatus = "pending" | "processing" | "completed" | "failed";

export interface JobStatusResponse {
  job_id: string;
  status: JobStatus;
  error_message: string | null;
  progress: number;
}

export interface UploadResponse {
  job_id: string;
  status: "pending";
}

export interface JobHistoryEntry {
  job_id: string;
  status: string;
  original_filename: string;
  created_at: string;
  progress: number;
}

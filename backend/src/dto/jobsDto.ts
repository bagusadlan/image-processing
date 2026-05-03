/** API-facing job summary (list / detail). */
export interface JobSummaryDto {
  job_id: string;
  status: string;
  original_filename: string;
  created_at: string;
  progress: number;
}

export interface JobDetailDto {
  job_id: string;
  status: string;
  error_message: string | null;
  progress: number;
}

export interface CreateJobResultDto {
  job_id: string;
  status: "pending";
}

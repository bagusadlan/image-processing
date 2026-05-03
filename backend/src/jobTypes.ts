export type JobStatus = "pending" | "processing" | "completed" | "failed";

export interface JobRow {
  id: string;
  status: JobStatus;
  error_message: string | null;
  input_path: string;
  output_path: string | null;
  original_filename: string;
  created_at: Date;
  updated_at: Date;
}

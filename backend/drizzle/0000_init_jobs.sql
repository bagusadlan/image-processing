CREATE TABLE IF NOT EXISTS jobs (
	id UUID PRIMARY KEY,
	status VARCHAR(32) NOT NULL CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
	error_message TEXT,
	input_path TEXT NOT NULL,
	output_path TEXT,
	original_filename TEXT NOT NULL,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_jobs_status_created ON jobs (status, created_at);
--> statement-breakpoint
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS progress INTEGER NOT NULL DEFAULT 0;

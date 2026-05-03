import { useCallback, useState } from "react";
import { AlertCircle, Download, Loader2, Upload } from "lucide-react";
import {
  downloadUrlForJob,
  MAX_BYTES,
  uploadImage,
  validateFile,
} from "./api";
import { useJobPolling } from "./useExponentialBackoffPoll";
import { Alert, AlertDescription, AlertTitle } from "./components/ui/alert";
import { Button } from "./components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./components/ui/card";
import { Input } from "./components/ui/input";

export default function App() {
  const [jobId, setJobId] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const { status, errorMessage, pollError } = useJobPolling(jobId);

  const onFile = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;

      setUploadError(null);
      setJobId(null);

      const validation = validateFile(file);
      if (validation) {
        setUploadError(validation);
        return;
      }

      setUploading(true);
      try {
        const res = await uploadImage(file);
        setJobId(res.job_id);
      } catch (err) {
        setUploadError(err instanceof Error ? err.message : "Upload failed");
      } finally {
        setUploading(false);
      }
    },
    []
  );

  const terminalFailed = status === "failed";
  const terminalOk = status === "completed";

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-lg space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">
            Image processing
          </h1>
          <p className="text-muted-foreground text-sm">
            Upload a JPEG, PNG, or WebP (max {(MAX_BYTES / (1024 * 1024)).toFixed(0)}MB).
            The image is resized, compressed, and converted to WebP in the background.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Upload</CardTitle>
            <CardDescription>
              Choose a file to start an async processing job.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <Input
                type="file"
                accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                onChange={onFile}
                disabled={uploading}
                className="cursor-pointer file:mr-3"
              />
              {uploading && (
                <Loader2 className="h-5 w-5 animate-spin text-primary shrink-0" />
              )}
            </div>

            {uploadError && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Upload error</AlertTitle>
                <AlertDescription>{uploadError}</AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {jobId && (
          <Card>
            <CardHeader>
              <CardTitle>Job</CardTitle>
              <CardDescription>Status updates with exponential backoff polling.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm">
                <span className="text-muted-foreground">Job ID: </span>
                <code className="text-xs bg-muted px-1.5 py-0.5 rounded break-all">
                  {jobId}
                </code>
              </p>
              <p className="text-sm flex items-center gap-2">
                <span className="text-muted-foreground">Status: </span>
                {status == null && (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Connecting…</span>
                  </>
                )}
                {status != null && (
                  <span className="font-medium capitalize">{status}</span>
                )}
              </p>

              {pollError && (
                <Alert variant="destructive">
                  <AlertTitle>Polling issue</AlertTitle>
                  <AlertDescription>{pollError}</AlertDescription>
                </Alert>
              )}

              {terminalFailed && errorMessage && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Processing failed</AlertTitle>
                  <AlertDescription>{errorMessage}</AlertDescription>
                </Alert>
              )}

              {terminalOk && (
                <Button asChild className="w-full sm:w-auto">
                  <a href={downloadUrlForJob(jobId)} download>
                    <Download className="h-4 w-4 mr-2" />
                    Download WebP
                  </a>
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        <p className="text-center text-xs text-muted-foreground flex items-center justify-center gap-1">
          <Upload className="h-3 w-3" />
          API and worker run separately; jobs are stored in Postgres.
        </p>
      </div>
    </div>
  );
}

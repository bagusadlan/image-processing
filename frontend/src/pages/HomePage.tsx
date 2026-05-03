import { useCallback, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Download, History, Loader2, Upload } from "lucide-react";
import {
  getDownloadUrl,
  useJobResultQuery,
  useRecentImagesQuery,
  useUploadImageMutation,
} from "@/services/jobsService";
import { MAX_BYTES, validateFile } from "@/utils/fileValidation";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";

export function HomePage() {
  const queryClient = useQueryClient();
  const [jobId, setJobId] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const {
    data: jobData,
    error: jobQueryError,
    isFetching: jobFetching,
    isLoading: jobLoading,
  } = useJobResultQuery(jobId);

  const {
    data: history = [],
    error: historyError,
    isLoading: historyLoading,
  } = useRecentImagesQuery(30);

  const uploadMutation = useUploadImageMutation();

  const status = jobData?.status ?? null;
  const progress = jobData?.progress ?? 0;
  const errorMessage = jobData?.error_message ?? null;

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

      try {
        const res = await uploadMutation.mutateAsync(file);
        setJobId(res.job_id);
      } catch (err) {
        setUploadError(err instanceof Error ? err.message : "Upload failed");
      }
    },
    [uploadMutation],
  );

  const terminalFailed = status === "failed";
  const terminalOk = status === "completed";
  const showProgress =
    jobId != null &&
    status != null &&
    (status === "pending" || status === "processing");
  const progressValue =
    status === "pending" ? Math.min(Math.max(progress, 2), 100) : progress;

  const pollError =
    jobQueryError instanceof Error ? jobQueryError.message : null;

  useEffect(() => {
    if (status === "completed" || status === "failed") {
      void queryClient.invalidateQueries({ queryKey: ["images", "recent"] });
    }
  }, [status, queryClient]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-lg space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">
            Image processing
          </h1>
          <p className="text-muted-foreground text-sm">
            Upload a JPEG, PNG, or WebP (max{" "}
            {(MAX_BYTES / (1024 * 1024)).toFixed(0)}MB). The image is resized,
            compressed, and converted to WebP in the background.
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
                disabled={uploadMutation.isPending}
                className="cursor-pointer file:mr-3"
              />
              {uploadMutation.isPending && (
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
              <CardTitle>Result</CardTitle>
              <CardDescription>
                Status refresh until your image is ready.
              </CardDescription>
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
                {(jobLoading || jobFetching) && status == null && (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Connecting…</span>
                  </>
                )}
                {status != null && (
                  <span className="font-medium capitalize">{status}</span>
                )}
              </p>

              {showProgress && (
                <div className="space-y-2 pt-1">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>
                      {status === "pending"
                        ? "Queued / waiting for worker"
                        : "Processing"}
                    </span>
                    <span>{Math.round(progressValue)}%</span>
                  </div>
                  <Progress value={progressValue} />
                </div>
              )}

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
                  <a href={getDownloadUrl(jobId)} download>
                    <Download className="h-4 w-4 mr-2" />
                    Download WebP
                  </a>
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="h-5 w-5" />
              Recent images
            </CardTitle>
            <CardDescription>See your latest uploads here</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {historyError && (
              <p className="text-sm text-destructive">
                {historyError instanceof Error
                  ? historyError.message
                  : "Could not load history"}
              </p>
            )}
            {historyLoading && (
              <p className="text-sm text-muted-foreground">Loading…</p>
            )}
            {!historyLoading && history.length === 0 && !historyError && (
              <p className="text-sm text-muted-foreground">No images yet.</p>
            )}
            <ul className="space-y-2 max-h-56 overflow-y-auto text-sm">
              {history.map((j) => (
                <li
                  key={j.job_id}
                  className="flex flex-col gap-0.5 rounded-md border border-border bg-muted/20 px-3 py-2"
                >
                  <span
                    className="font-medium truncate"
                    title={j.original_filename}
                  >
                    {j.original_filename}
                  </span>
                  <span className="text-xs text-muted-foreground flex justify-between gap-2">
                    <span className="capitalize">{j.status}</span>
                    <span>{new Date(j.created_at).toLocaleString()}</span>
                  </span>
                  <code className="text-[10px] text-muted-foreground truncate">
                    {j.job_id}
                  </code>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground flex items-center justify-center gap-1">
          <Upload className="h-3 w-3" />
          Processing happens in the background, status updates automatically.
        </p>
      </div>
    </div>
  );
}

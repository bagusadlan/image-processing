import { useEffect, useState } from "react";
import type { JobStatus, JobStatusResponse } from "./api";
import { fetchJobStatus } from "./api";

const INITIAL_MS = 400;
const MAX_MS = 8000;
const MULTIPLIER = 2;

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const t = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(t);
      reject(new DOMException("Aborted", "AbortError"));
    };
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

export function useJobPolling(jobId: string | null) {
  const [status, setStatus] = useState<JobStatus | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pollError, setPollError] = useState<string | null>(null);

  useEffect(() => {
    if (!jobId) {
      setStatus(null);
      setErrorMessage(null);
      setPollError(null);
      return;
    }

    const ac = new AbortController();
    let delay = INITIAL_MS;

    const run = async () => {
      try {
        for (;;) {
          if (ac.signal.aborted) return;
          let data: JobStatusResponse;
          try {
            data = await fetchJobStatus(jobId);
          } catch (e) {
            setPollError(e instanceof Error ? e.message : "Poll failed");
            await sleep(delay, ac.signal);
            delay = Math.min(delay * MULTIPLIER, MAX_MS);
            continue;
          }
          setPollError(null);
          setStatus(data.status);
          setErrorMessage(data.error_message);
          if (data.status === "completed" || data.status === "failed") {
            return;
          }
          await sleep(delay, ac.signal);
          delay = Math.min(delay * MULTIPLIER, MAX_MS);
        }
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
        setPollError(e instanceof Error ? e.message : "Poll failed");
      }
    };

    void run();

    return () => ac.abort();
  }, [jobId]);

  return { status, errorMessage, pollError };
}

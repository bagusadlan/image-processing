import { useEffect, useRef } from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import * as jobsRepository from "@/repositories/jobsRepository";

const POLL_BASE_MS = 400;
const POLL_MAX_MS = 8000;

export function useRecentImagesQuery(limit: number) {
  return useQuery({
    queryKey: ["images", "recent", limit] as const,
    queryFn: () => jobsRepository.fetchJobList(limit),
  });
}

export function useUploadImageMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => jobsRepository.uploadImage(file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["images", "recent"] });
    },
  });
}

export function useJobResultQuery(jobId: string | null) {
  const delayRef = useRef(POLL_BASE_MS);

  useEffect(() => {
    delayRef.current = POLL_BASE_MS;
  }, [jobId]);

  return useQuery({
    queryKey: ["job", "result", jobId] as const,
    queryFn: async () => {
      const r = await jobsRepository.fetchJobStatus(jobId!);
      if (r.status !== "completed" && r.status !== "failed") {
        delayRef.current = Math.min(delayRef.current * 2, POLL_MAX_MS);
      } else {
        delayRef.current = POLL_BASE_MS;
      }
      return r;
    },
    enabled: !!jobId,
    staleTime: 0,
    refetchInterval: (query) => {
      const d = query.state.data;
      if (!jobId) return false;
      if (!d) return delayRef.current;
      if (d.status === "completed" || d.status === "failed") return false;
      return delayRef.current;
    },
  });
}

export { getDownloadUrl } from "@/repositories/jobsRepository";

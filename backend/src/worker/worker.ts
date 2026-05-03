import path from "node:path";
import {
  OUTPUT_DIR,
  STALE_PROCESSING_MS,
  WORKER_POLL_MS,
} from "../config/config.js";
import { initDb } from "../database/initDb.js";
import {
  claimNextJob,
  markJobCompleted,
  markJobFailed,
  reclaimStaleJobs,
  setJobProgress,
} from "../repositories/jobsRepository.js";
import { processImageToWebp } from "../lib/imagePipeline.js";

await initDb();

async function processOne(): Promise<void> {
  await reclaimStaleJobs(STALE_PROCESSING_MS);
  const job = await claimNextJob();
  if (!job) return;

  const outputFilename = `${job.id}.webp`;
  const outputPath = path.join(OUTPUT_DIR, outputFilename);

  try {
    await processImageToWebp(job.input_path, outputPath, async (pct) => {
      await setJobProgress(job.id, pct);
    });
    await markJobCompleted(job.id, outputPath);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unknown processing error";
    await markJobFailed(job.id, message);
  }
}

async function loop(): Promise<void> {
  for (;;) {
    try {
      await processOne();
    } catch (e) {
      console.error("Worker loop error:", e);
    }
    await new Promise((r) => setTimeout(r, WORKER_POLL_MS));
  }
}

console.log("Worker started");
void loop();

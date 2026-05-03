import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { Hono } from "hono";
import { cors } from "hono/cors";
import {
  ALLOWED_MIME,
  MAX_FILE_BYTES,
  OUTPUT_DIR,
  UPLOAD_DIR,
} from "./config.js";
import { pool } from "./db.js";
import { insertJob, getJobById } from "./jobsRepo.js";

export const app = new Hono();

app.use(
  "*",
  cors({
    origin: "*",
    allowMethods: ["GET", "POST", "OPTIONS"],
    allowHeaders: ["Content-Type"],
  })
);

app.get("/health", (c) => c.json({ ok: true }));

app.post("/api/jobs", async (c) => {
  let body: Record<string, unknown>;
  try {
    body = await c.req.parseBody();
  } catch {
    return c.json({ error: "Invalid multipart body" }, 400);
  }
  const file = body["file"];
  if (!file || typeof file === "string" || !(file instanceof File)) {
    return c.json({ error: "Missing file field 'file'" }, 400);
  }
  if (file.size > MAX_FILE_BYTES) {
    return c.json(
      { error: `File exceeds maximum size of ${MAX_FILE_BYTES} bytes` },
      413
    );
  }
  const type = file.type || "";
  if (!ALLOWED_MIME.has(type)) {
    return c.json(
      {
        error:
          "Unsupported image type. Allowed: JPEG, PNG, WebP (image/jpeg, image/png, image/webp).",
      },
      415
    );
  }

  const id = randomUUID();
  const ext = extensionForMime(type);
  const inputFilename = `${id}${ext}`;
  const inputPath = path.join(UPLOAD_DIR, inputFilename);

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const buf = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(inputPath, buf);

  await insertJob(pool, {
    id,
    status: "pending",
    input_path: inputPath,
    original_filename: file.name || inputFilename,
  });

  return c.json({ job_id: id, status: "pending" as const }, 201);
});

app.get("/api/jobs/:id", async (c) => {
  const id = c.req.param("id");
  const job = await getJobById(pool, id);
  if (!job) {
    return c.json({ error: "Job not found" }, 404);
  }
  return c.json({
    job_id: job.id,
    status: job.status,
    error_message: job.error_message,
  });
});

app.get("/api/jobs/:id/download", async (c) => {
  const id = c.req.param("id");
  const job = await getJobById(pool, id);
  if (!job) {
    return c.json({ error: "Job not found" }, 404);
  }
  if (job.status !== "completed" || !job.output_path) {
    return c.json(
      { error: "Job is not completed or output is not available" },
      409
    );
  }
  try {
    const stat = await fs.stat(job.output_path);
    if (!stat.isFile()) {
      return c.json({ error: "Output file missing" }, 404);
    }
  } catch {
    return c.json({ error: "Output file missing" }, 404);
  }

  const bytes = await fs.readFile(job.output_path);
  const name = path.basename(job.original_filename, path.extname(job.original_filename)) + ".webp";
  return c.body(bytes, 200, {
    "Content-Type": "image/webp",
    "Content-Disposition": `attachment; filename="${encodeURIComponent(name)}"`,
  });
});

function extensionForMime(mime: string): string {
  switch (mime) {
    case "image/jpeg":
      return ".jpg";
    case "image/png":
      return ".png";
    case "image/webp":
      return ".webp";
    default:
      return ".bin";
  }
}

import type { Context } from "hono";
import { isAppError } from "../lib/appError.js";
import { jsonError, jsonSuccess } from "../lib/http.js";
import * as jobsService from "../services/jobsService.js";

export async function listJobs(c: Context) {
  const limit = jobsService.parseListLimit(c.req.query("limit"));
  const data = await jobsService.listJobSummaries(limit);
  return jsonSuccess(c, data, "Success", 200);
}

export async function createJob(c: Context) {
  try {
    let body: Record<string, unknown>;
    try {
      body = await c.req.parseBody();
    } catch {
      return jsonError(c, "Invalid multipart body", 400);
    }
    const file = body["file"];
    if (!file || typeof file === "string" || !(file instanceof File)) {
      return jsonError(c, "Missing file field 'file'", 400);
    }
    const result = await jobsService.createJobFromUpload(file);
    return jsonSuccess(c, result, "Created", 201);
  } catch (e) {
    if (isAppError(e)) return jsonError(c, e.message, e.statusCode);
    throw e;
  }
}

export async function getJob(c: Context) {
  const id = c.req.param("id");
  if (!id) return jsonError(c, "Job not found", 404);
  const job = await jobsService.getJobDetail(id);
  if (!job) return jsonError(c, "Job not found", 404);
  return jsonSuccess(c, job, "Success", 200);
}

export async function downloadJob(c: Context) {
  try {
    const id = c.req.param("id");
    if (!id) return jsonError(c, "Job not found", 404);
    const { body, filename } = await jobsService.getCompletedJobFile(id);
    return c.body(new Uint8Array(body), 200, {
      "Content-Type": "image/webp",
      "Content-Disposition": `attachment; filename="${encodeURIComponent(filename)}"`,
    });
  } catch (e) {
    if (isAppError(e)) return jsonError(c, e.message, e.statusCode);
    throw e;
  }
}

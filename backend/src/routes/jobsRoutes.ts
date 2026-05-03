import { Hono } from "hono";
import * as jobsController from "../controllers/jobsController.js";

export const jobsRoutes = new Hono();

jobsRoutes.get("/", jobsController.listJobs);
jobsRoutes.post("/", jobsController.createJob);
jobsRoutes.get("/:id/download", jobsController.downloadJob);
jobsRoutes.get("/:id", jobsController.getJob);

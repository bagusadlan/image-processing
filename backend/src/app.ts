import { Hono } from "hono";
import { cors } from "hono/cors";
import * as healthController from "./controllers/healthController.js";
import { jobsRoutes } from "./routes/jobsRoutes.js";

export const app = new Hono();

app.use(
  "*",
  cors({
    origin: "*",
    allowMethods: ["GET", "POST", "OPTIONS"],
    allowHeaders: ["Content-Type"],
  })
);

app.get("/health", healthController.getHealth);
app.route("/api/jobs", jobsRoutes);

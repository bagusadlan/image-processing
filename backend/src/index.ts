import { serve } from "@hono/node-server";
import { PORT } from "./config.js";
import { app } from "./app.js";
import { initDb } from "./db.js";

await initDb();

serve({ fetch: app.fetch, port: PORT }, (info) => {
  console.log(`API listening on http://localhost:${info.port}`);
});

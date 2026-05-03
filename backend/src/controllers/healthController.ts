import type { Context } from "hono";
import { jsonSuccess } from "../lib/http.js";

export function getHealth(c: Context) {
  return jsonSuccess(c, { ok: true }, "Success", 200);
}

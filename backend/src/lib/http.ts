import type { Context } from "hono";

type SuccessCode = 200 | 201;
type ErrorCode = 400 | 404 | 409 | 413 | 415;

export function jsonSuccess<T>(
  c: Context,
  data: T,
  message = "Success",
  code: SuccessCode = 200
) {
  return c.json({ status: "success" as const, message, data }, code);
}

export function jsonError(
  c: Context,
  message: string,
  code: ErrorCode = 400
) {
  return c.json({ status: "error" as const, message }, code);
}

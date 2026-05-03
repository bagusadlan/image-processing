import { describe, expect, it } from "vitest";
import { app } from "./app.js";

describe("Hono app", () => {
  it("GET /health returns ok", async () => {
    const res = await app.request("/health");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      status: "success",
      message: "Success",
      data: { ok: true },
    });
  });
});

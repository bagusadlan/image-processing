import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import {
  MAX_LONG_SIDE,
  processImageToWebp,
  WEBP_QUALITY,
} from "./imagePipeline.js";

describe("processImageToWebp", () => {
  it("resizes long side to max 1280 and outputs webp", async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "imgtest-"));
    const input = path.join(dir, "in.png");
    const output = path.join(dir, "out.webp");

    await sharp({
      create: {
        width: 2000,
        height: 1000,
        channels: 3,
        background: { r: 40, g: 120, b: 200 },
      },
    })
      .png()
      .toFile(input);

    await processImageToWebp(input, output);

    const meta = await sharp(output).metadata();
    expect(meta.format).toBe("webp");
    const maxDim = Math.max(meta.width ?? 0, meta.height ?? 0);
    expect(maxDim).toBeLessThanOrEqual(MAX_LONG_SIDE);
    expect(meta.width).toBe(MAX_LONG_SIDE);
    expect(meta.height).toBe(640);
  });
});

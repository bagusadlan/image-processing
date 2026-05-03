import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

export const MAX_LONG_SIDE = 1280;
export const WEBP_QUALITY = 80;

export async function processImageToWebp(
  inputPath: string,
  outputPath: string,
  onProgress?: (percent: number) => void | Promise<void>
): Promise<void> {
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await onProgress?.(15);

  const pipeline = sharp(inputPath)
    .resize(MAX_LONG_SIDE, MAX_LONG_SIDE, {
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: WEBP_QUALITY });

  await onProgress?.(45);

  await pipeline.toFile(outputPath);

  await onProgress?.(92);
}

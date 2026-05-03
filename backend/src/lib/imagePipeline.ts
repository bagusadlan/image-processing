import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

export const MAX_LONG_SIDE = 1280;
export const WEBP_QUALITY = 80;

export async function processImageToWebp(
  inputPath: string,
  outputPath: string
): Promise<void> {
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await sharp(inputPath)
    .resize(MAX_LONG_SIDE, MAX_LONG_SIDE, {
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: WEBP_QUALITY })
    .toFile(outputPath);
}

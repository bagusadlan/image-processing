const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export const MAX_BYTES = 20 * 1024 * 1024;

export function validateFile(file: File): string | null {
  if (!ALLOWED_TYPES.has(file.type)) {
    return "Please choose a JPEG, PNG, or WebP image.";
  }
  if (file.size > MAX_BYTES) {
    return "File must be 20MB or smaller.";
  }
  return null;
}

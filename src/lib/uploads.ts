import { randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { ensureStorageDirs } from "./db";

const ALLOWED_MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "application/pdf": ".pdf",
};

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const SAFE_UPLOAD_FILENAME_REGEX = /^[a-zA-Z0-9_-]+\.[a-zA-Z0-9]{2,5}$/;
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

export class UploadValidationError extends Error {}

/** Detects file MIME type from binary magic bytes rather than trusting client headers. */
export function detectMagicMime(buffer: Buffer): string | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  if (buffer.length >= PNG_MAGIC.length && buffer.subarray(0, PNG_MAGIC.length).equals(PNG_MAGIC)) {
    return "image/png";
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  if (buffer.length >= 5 && buffer.subarray(0, 5).toString("ascii") === "%PDF-") {
    return "application/pdf";
  }
  return null;
}

export async function saveUploadedFile(
  file: File,
  prefix: string,
  allowPdf = true
): Promise<{ url: string; filename: string }> {
  if (file.size === 0) {
    throw new UploadValidationError("File yang diunggah kosong.");
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new UploadValidationError("Ukuran file melebihi batas maksimal 5 MB.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const detectedMime = detectMagicMime(buffer);
  const ext = detectedMime ? ALLOWED_MIME_TO_EXT[detectedMime] : undefined;
  if (!detectedMime || !ext || (!allowPdf && detectedMime === "application/pdf")) {
    throw new UploadValidationError(
      allowPdf
        ? "Format file harus JPG, PNG, WEBP, atau PDF yang valid."
        : "Format gambar harus JPG, PNG, atau WEBP yang valid."
    );
  }

  const { uploadsDir } = ensureStorageDirs();
  const safePrefix = prefix.replace(/[^a-z0-9_-]/gi, "").slice(0, 20) || "file";
  const filename = `${safePrefix}-${Date.now()}-${randomBytes(8).toString("hex")}${ext}`;
  const destination = path.join(uploadsDir, filename);
  fs.writeFileSync(destination, buffer);

  return {
    filename,
    url: `/api/uploads/${filename}`,
  };
}

export function resolveSafeUploadPath(filename: string): string | null {
  if (!SAFE_UPLOAD_FILENAME_REGEX.test(filename)) return null;
  const { uploadsDir } = ensureStorageDirs();
  const baseDir = path.resolve(uploadsDir);
  const fullPath = path.resolve(baseDir, filename);
  if (!fullPath.startsWith(baseDir + path.sep)) return null;
  try {
    if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) return null;
  } catch {
    return null;
  }
  return fullPath;
}

export function isPrivateUploadFilename(filename: string): boolean {
  return filename.startsWith("bukti-");
}

export function deleteUploadedFileByUrl(url: string | null | undefined): void {
  if (!url || !url.startsWith("/api/uploads/")) return;
  const filename = url.slice("/api/uploads/".length);
  const fullPath = resolveSafeUploadPath(filename);
  if (!fullPath) return;
  try {
    fs.unlinkSync(fullPath);
  } catch {
    // Ignore missing or already-removed upload files.
  }
}

export function getMimeTypeForFilename(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".pdf")) return "application/pdf";
  return "application/octet-stream";
}

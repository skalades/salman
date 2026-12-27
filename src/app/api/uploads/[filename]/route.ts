import fs from "node:fs";
import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import {
  getMimeTypeForFilename,
  isPrivateUploadFilename,
  resolveSafeUploadPath,
} from "@/lib/uploads";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  const fullPath = resolveSafeUploadPath(filename);
  if (!fullPath) {
    return NextResponse.json({ error: "Berkas tidak ditemukan." }, { status: 404 });
  }

  const isPrivate = isPrivateUploadFilename(filename);
  if (isPrivate) {
    const auth = await requireAdminSession();
    if (auth.response) {
      return auth.response;
    }
  }

  const mimeType = getMimeTypeForFilename(filename);
  const fileBuffer = fs.readFileSync(fullPath);
  const headers: Record<string, string> = {
    "Content-Type": mimeType,
    "Cache-Control": isPrivate ? "private, no-store" : "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
  };

  if (mimeType === "application/pdf") {
    headers["Content-Disposition"] = `attachment; filename="${filename}"`;
    headers["Content-Security-Policy"] = "default-src 'none'; sandbox";
  }

  return new NextResponse(fileBuffer, {
    status: 200,
    headers,
  });
}

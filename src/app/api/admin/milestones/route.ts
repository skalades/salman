import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { getDb, listMilestones } from "@/lib/db";
import {
  deleteUploadedFileByUrl,
  saveUploadedFile,
  UploadValidationError,
} from "@/lib/uploads";
import { milestoneSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdminSession();
  if (auth.response) {
    return auth.response;
  }
  return NextResponse.json({ milestones: listMilestones() });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminSession();
  if (auth.response) {
    return auth.response;
  }

  let photoUrl = "";

  try {
    const contentType = request.headers.get("content-type") ?? "";
    let rawBody: Record<string, unknown> = {};
    let photoFile: File | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const rawCost = String(formData.get("estimatedCost") ?? "").trim();
      rawBody = {
        title: String(formData.get("title") ?? ""),
        summary: String(formData.get("summary") ?? ""),
        estimatedCost: rawCost === "" ? null : Number(rawCost),
        progressPercent: Number(formData.get("progressPercent") ?? 0),
        status: String(formData.get("status") ?? "planned"),
        sortOrder: Number(formData.get("sortOrder") ?? 0),
      };
      const photo = formData.get("photoFile");
      if (photo instanceof File && photo.size > 0) {
        photoFile = photo;
      }
    } else {
      rawBody = (await request.json()) as Record<string, unknown>;
    }

    const parsed = milestoneSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data tahap pembangunan tidak valid." },
        { status: 400 }
      );
    }

    if (photoFile) {
      const saved = await saveUploadedFile(photoFile, "tahap", false);
      photoUrl = saved.url;
    }

    const m = parsed.data;
    const db = getDb();
    db.prepare(`
      INSERT INTO construction_milestones (
        title, summary, estimated_cost, progress_percent, status, photo_url, sort_order, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
    `).run(m.title, m.summary, m.estimatedCost ?? null, m.progressPercent, m.status, photoUrl, m.sortOrder);

    return NextResponse.json({ milestones: listMilestones() }, { status: 201 });
  } catch (error) {
    if (photoUrl) {
      deleteUploadedFileByUrl(photoUrl);
    }
    if (error instanceof UploadValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Milestone creation failed:", error);
    return NextResponse.json({ error: "Gagal menyimpan tahap pembangunan." }, { status: 500 });
  }
}

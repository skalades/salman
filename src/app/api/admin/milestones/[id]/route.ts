import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { getDb, listMilestones } from "@/lib/db";
import {
  deleteUploadedFileByUrl,
  saveUploadedFile,
  UploadValidationError,
} from "@/lib/uploads";
import { milestoneSchema } from "@/lib/validation";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession();
  if (auth.response) {
    return auth.response;
  }

  const { id } = await context.params;
  const milestoneId = Number(id);
  if (!Number.isInteger(milestoneId) || milestoneId <= 0) {
    return NextResponse.json({ error: "ID tahap tidak valid." }, { status: 400 });
  }

  let newlyUploadedPhotoUrl = "";

  try {
    const db = getDb();
    const existing = db
      .prepare("SELECT photo_url FROM construction_milestones WHERE id = ?")
      .get(milestoneId) as { photo_url: string } | undefined;
    if (!existing) {
      return NextResponse.json({ error: "Tahap pembangunan tidak ditemukan." }, { status: 404 });
    }

    const oldPhotoUrl = String(existing.photo_url ?? "");
    const contentType = request.headers.get("content-type") ?? "";
    let rawBody: Record<string, unknown> = {};
    let photoFile: File | null = null;
    let photoUrl = oldPhotoUrl;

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
        { error: parsed.error.issues[0]?.message ?? "Data tahap tidak valid." },
        { status: 400 }
      );
    }

    if (photoFile) {
      const saved = await saveUploadedFile(photoFile, "tahap", false);
      newlyUploadedPhotoUrl = saved.url;
      photoUrl = saved.url;
    }

    const m = parsed.data;
    db.prepare(`
      UPDATE construction_milestones
      SET title = ?, summary = ?, estimated_cost = ?, progress_percent = ?, status = ?, photo_url = ?, sort_order = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(m.title, m.summary, m.estimatedCost ?? null, m.progressPercent, m.status, photoUrl, m.sortOrder, milestoneId);

    if (newlyUploadedPhotoUrl && oldPhotoUrl && oldPhotoUrl !== newlyUploadedPhotoUrl) {
      deleteUploadedFileByUrl(oldPhotoUrl);
    }

    return NextResponse.json({ milestones: listMilestones() });
  } catch (error) {
    if (newlyUploadedPhotoUrl) {
      deleteUploadedFileByUrl(newlyUploadedPhotoUrl);
    }
    if (error instanceof UploadValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Milestone update failed:", error);
    return NextResponse.json({ error: "Gagal memperbarui tahap pembangunan." }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession();
  if (auth.response) {
    return auth.response;
  }

  const { id } = await context.params;
  const milestoneId = Number(id);
  if (!Number.isInteger(milestoneId) || milestoneId <= 0) {
    return NextResponse.json({ error: "ID tahap tidak valid." }, { status: 400 });
  }

  const db = getDb();
  const existing = db
    .prepare("SELECT photo_url FROM construction_milestones WHERE id = ?")
    .get(milestoneId) as { photo_url?: string } | undefined;
  if (!existing) {
    return NextResponse.json({ error: "Tahap pembangunan tidak ditemukan." }, { status: 404 });
  }

  db.prepare("DELETE FROM construction_milestones WHERE id = ?").run(milestoneId);
  if (existing.photo_url) {
    deleteUploadedFileByUrl(existing.photo_url);
  }
  return NextResponse.json({ deleted: true });
}

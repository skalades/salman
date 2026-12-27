import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { getDb, mapDonationRow } from "@/lib/db";
import { deleteUploadedFileByUrl } from "@/lib/uploads";
import { donationUpdateSchema } from "@/lib/validation";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession();
  if (auth.response) {
    return auth.response;
  }

  const { id } = await context.params;
  const donationId = Number(id);
  if (!Number.isInteger(donationId) || donationId <= 0) {
    return NextResponse.json({ error: "ID donasi tidak valid." }, { status: 400 });
  }

  try {
    const body = await request.json();
    const parsed = donationUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Status verifikasi tidak valid." },
        { status: 400 }
      );
    }

    const db = getDb();
    const existing = db.prepare("SELECT id FROM donations WHERE id = ?").get(donationId);
    if (!existing) {
      return NextResponse.json({ error: "Data donasi tidak ditemukan." }, { status: 404 });
    }

    const { status, adminNote } = parsed.data;
    if (status === "verified") {
      db.prepare(
        "UPDATE donations SET status = ?, admin_note = ?, verified_at = datetime('now') WHERE id = ?"
      ).run(status, adminNote, donationId);
    } else {
      db.prepare(
        "UPDATE donations SET status = ?, admin_note = ?, verified_at = NULL WHERE id = ?"
      ).run(status, adminNote, donationId);
    }

    const updated = db
      .prepare("SELECT * FROM donations WHERE id = ?")
      .get(donationId) as Record<string, unknown>;

    return NextResponse.json({ donation: mapDonationRow(updated) });
  } catch (error) {
    console.error("Donation update failed:", error);
    return NextResponse.json({ error: "Gagal memperbarui status donasi." }, { status: 500 });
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
  const donationId = Number(id);
  if (!Number.isInteger(donationId) || donationId <= 0) {
    return NextResponse.json({ error: "ID donasi tidak valid." }, { status: 400 });
  }

  const db = getDb();
  const existing = db
    .prepare("SELECT proof_url FROM donations WHERE id = ?")
    .get(donationId) as { proof_url?: string } | undefined;
  if (!existing) {
    return NextResponse.json({ error: "Data donasi tidak ditemukan." }, { status: 404 });
  }

  db.prepare("DELETE FROM donations WHERE id = ?").run(donationId);
  if (existing.proof_url) {
    deleteUploadedFileByUrl(existing.proof_url);
  }
  return NextResponse.json({ deleted: true });
}

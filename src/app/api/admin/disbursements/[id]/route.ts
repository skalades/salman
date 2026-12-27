import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { deleteUploadedFileByUrl } from "@/lib/uploads";

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession();
  if (auth.response) {
    return auth.response;
  }

  const { id } = await context.params;
  const itemId = Number(id);
  if (!Number.isInteger(itemId) || itemId <= 0) {
    return NextResponse.json({ error: "ID pengeluaran tidak valid." }, { status: 400 });
  }

  const db = getDb();
  const existing = db
    .prepare("SELECT receipt_url FROM disbursements WHERE id = ?")
    .get(itemId) as { receipt_url?: string } | undefined;
  if (!existing) {
    return NextResponse.json({ error: "Catatan pengeluaran tidak ditemukan." }, { status: 404 });
  }

  db.prepare("DELETE FROM disbursements WHERE id = ?").run(itemId);
  if (existing.receipt_url) {
    deleteUploadedFileByUrl(existing.receipt_url);
  }
  return NextResponse.json({ deleted: true });
}

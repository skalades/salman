import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { getDb, listWakafPackages } from "@/lib/db";
import { packageSchema } from "@/lib/validation";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession();
  if (auth.response) {
    return auth.response;
  }

  const { id } = await context.params;
  const packageId = Number(id);
  if (!Number.isInteger(packageId) || packageId <= 0) {
    return NextResponse.json({ error: "ID paket tidak valid." }, { status: 400 });
  }

  try {
    const body = await request.json();
    const parsed = packageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data paket wakaf tidak valid." },
        { status: 400 }
      );
    }

    const p = parsed.data;
    const db = getDb();
    const result = db
      .prepare(`
        UPDATE wakaf_packages
        SET name = ?, unit_label = ?, unit_price = ?, target_qty = ?, description = ?, sort_order = ?, is_active = ?
        WHERE id = ?
      `)
      .run(p.name, p.unitLabel, p.unitPrice, p.targetQty, p.description, p.sortOrder, p.isActive ? 1 : 0, packageId);

    if (result.changes === 0) {
      return NextResponse.json({ error: "Paket wakaf tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ packages: listWakafPackages(false) });
  } catch (error) {
    console.error("Package update failed:", error);
    return NextResponse.json({ error: "Gagal memperbarui paket wakaf." }, { status: 500 });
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
  const packageId = Number(id);
  if (!Number.isInteger(packageId) || packageId <= 0) {
    return NextResponse.json({ error: "ID paket tidak valid." }, { status: 400 });
  }

  const db = getDb();
  const result = db.prepare("DELETE FROM wakaf_packages WHERE id = ?").run(packageId);
  if (result.changes === 0) {
    return NextResponse.json({ error: "Paket wakaf tidak ditemukan." }, { status: 404 });
  }
  return NextResponse.json({ deleted: true });
}

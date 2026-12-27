import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { getDb, listWakafPackages } from "@/lib/db";
import { packageSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdminSession();
  if (auth.response) {
    return auth.response;
  }
  return NextResponse.json({ packages: listWakafPackages(false) });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminSession();
  if (auth.response) {
    return auth.response;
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
    db.prepare(`
      INSERT INTO wakaf_packages (name, unit_label, unit_price, target_qty, description, sort_order, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(p.name, p.unitLabel, p.unitPrice, p.targetQty, p.description, p.sortOrder, p.isActive ? 1 : 0);

    return NextResponse.json({ packages: listWakafPackages(false) }, { status: 201 });
  } catch (error) {
    console.error("Package creation failed:", error);
    return NextResponse.json({ error: "Gagal menambah paket wakaf." }, { status: 500 });
  }
}

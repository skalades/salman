import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { getCampaignTotals, getDb, listAllDonations, mapDonationRow } from "@/lib/db";
import { generateDonationCode } from "@/lib/format";
import { manualDonationCreateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdminSession();
  if (auth.response) {
    return auth.response;
  }
  return NextResponse.json({
    donations: listAllDonations(),
    totals: getCampaignTotals(),
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminSession();
  if (auth.response) {
    return auth.response;
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const parsed = manualDonationCreateSchema.safeParse({
      ...body,
      paymentMethod: body.paymentMethod || "Tunai / Kotak Amal Sekolah",
    });
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data donasi tunai tidak valid." },
        { status: 400 }
      );
    }

    const db = getDb();
    let code = generateDonationCode();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const exists = db.prepare("SELECT id FROM donations WHERE code = ?").get(code);
      if (!exists) break;
      code = generateDonationCode();
    }

    const d = parsed.data;
    const result = db
      .prepare(`
        INSERT INTO donations (
          code, donor_name, is_anonymous, category, class_or_batch, whatsapp,
          donation_type, package_summary, base_amount, unique_code, amount, payment_method, proof_url, prayer_message,
          status, admin_note, verified_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, '', ?, 'verified', ?, datetime('now'))
      `)
      .run(
        code,
        d.donorName,
        d.isAnonymous ? 1 : 0,
        d.category,
        d.classOrBatch,
        d.whatsapp,
        d.donationType,
        d.packageSummary,
        d.amount,
        d.amount,
        d.paymentMethod,
        d.prayerMessage,
        d.adminNote
      );

    const row = db
      .prepare("SELECT * FROM donations WHERE id = ?")
      .get(result.lastInsertRowid) as Record<string, unknown>;

    return NextResponse.json({ donation: mapDonationRow(row) }, { status: 201 });
  } catch (error) {
    console.error("Manual donation insert failed:", error);
    return NextResponse.json({ error: "Gagal mencatat donasi manual." }, { status: 500 });
  }
}

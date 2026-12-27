import { NextRequest, NextResponse } from "next/server";
import { getDb, mapDonationRow } from "@/lib/db";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const TRACK_LIMIT = 30;
const TRACK_WINDOW_MS = 5 * 60 * 1000;

export async function GET(request: NextRequest) {
  const clientIp = getClientIp(request);
  const limit = checkRateLimit("donations_track", clientIp, TRACK_LIMIT, TRACK_WINDOW_MS);
  if (!limit.allowed) {
    return rateLimitResponse(
      limit.retryAfterSeconds,
      "Terlalu banyak permintaan pelacakan. Silakan tunggu beberapa saat."
    );
  }

  const code = (request.nextUrl.searchParams.get("code") ?? "").trim().toUpperCase();
  if (!code) {
    return NextResponse.json({ error: "Masukkan kode donasi terlebih dahulu." }, { status: 400 });
  }

  try {
    const db = getDb();
    const row = db
      .prepare("SELECT * FROM donations WHERE UPPER(code) = ? LIMIT 1")
      .get(code) as Record<string, unknown> | undefined;

    if (!row) {
      return NextResponse.json(
        { error: `Kode donasi ${code} tidak ditemukan. Periksa kembali huruf dan angkanya.` },
        { status: 404 }
      );
    }

    const record = mapDonationRow(row);
    // Do not expose raw WhatsApp number on public code lookup.
    return NextResponse.json({
      donation: {
        code: record.code,
        displayName: record.isAnonymous ? "Hamba Allah" : record.donorName,
        category: record.category,
        classOrBatch: record.classOrBatch,
        donationType: record.donationType,
        packageSummary: record.packageSummary,
        baseAmount: record.baseAmount,
        uniqueCode: record.uniqueCode,
        amount: record.amount,
        paymentMethod: record.paymentMethod,
        hasProof: Boolean(record.proofUrl),
        prayerMessage: record.prayerMessage,
        status: record.status,
        adminNote: record.adminNote,
        createdAt: record.createdAt,
        verifiedAt: record.verifiedAt,
      },
    });
  } catch (error) {
    console.error("Failed to track donation:", error);
    return NextResponse.json({ error: "Gagal melacak status donasi." }, { status: 500 });
  }
}

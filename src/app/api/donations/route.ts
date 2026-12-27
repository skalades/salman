import { NextRequest, NextResponse } from "next/server";
import {
  getNextUniqueCode,
  listPublicVerifiedDonations,
  mapDonationRow,
  runInImmediateTransaction,
} from "@/lib/db";
import { generateDonationCode } from "@/lib/format";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";
import {
  deleteUploadedFileByUrl,
  saveUploadedFile,
  UploadValidationError,
} from "@/lib/uploads";
import { donationCreateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

const DONATION_POST_LIMIT = 10;
const DONATION_POST_WINDOW_MS = 15 * 60 * 1000;

export async function GET() {
  try {
    return NextResponse.json({ donations: listPublicVerifiedDonations() });
  } catch (error) {
    console.error("Failed to list donations:", error);
    return NextResponse.json({ error: "Gagal memuat daftar donatur." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const clientIp = getClientIp(request);
  const limit = checkRateLimit(
    "donations_post",
    clientIp,
    DONATION_POST_LIMIT,
    DONATION_POST_WINDOW_MS
  );
  if (!limit.allowed) {
    return rateLimitResponse(
      limit.retryAfterSeconds,
      "Terlalu banyak pengiriman donasi dari jaringan ini. Silakan coba lagi beberapa menit lagi."
    );
  }

  let proofUrl = "";

  try {
    const contentType = request.headers.get("content-type") ?? "";
    let rawBody: Record<string, unknown> = {};
    let proofFile: File | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const rawPreferredCode = formData.get("preferredUniqueCode");
      rawBody = {
        donorName: String(formData.get("donorName") ?? ""),
        isAnonymous: formData.get("isAnonymous") === "true",
        category: String(formData.get("category") ?? "umum"),
        classOrBatch: String(formData.get("classOrBatch") ?? ""),
        whatsapp: String(formData.get("whatsapp") ?? ""),
        donationType: String(formData.get("donationType") ?? "infaq_umum"),
        packageSummary: String(formData.get("packageSummary") ?? ""),
        amount: formData.get("amount"),
        preferredUniqueCode:
          rawPreferredCode !== null && String(rawPreferredCode).trim() !== ""
            ? rawPreferredCode
            : undefined,
        paymentMethod: String(formData.get("paymentMethod") ?? "Transfer Bank"),
        prayerMessage: String(formData.get("prayerMessage") ?? ""),
      };

      const candidate = formData.get("proofFile");
      if (candidate instanceof File && candidate.size > 0) {
        proofFile = candidate;
      }
    } else {
      rawBody = (await request.json()) as Record<string, unknown>;
    }

    const parsed = donationCreateSchema.safeParse(rawBody);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message ?? "Data donasi tidak valid.";
      return NextResponse.json({ error: firstIssue, issues: parsed.error.issues }, { status: 400 });
    }

    if (proofFile) {
      const saved = await saveUploadedFile(proofFile, "bukti", true);
      proofUrl = saved.url;
    }

    const data = parsed.data;
    const isCashPayment = data.paymentMethod.toLowerCase().includes("tunai");

    const createdRow = runInImmediateTransaction((db) => {
      let code = generateDonationCode();
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const exists = db.prepare("SELECT id FROM donations WHERE code = ?").get(code);
        if (!exists) break;
        code = generateDonationCode();
      }

      const uniqueCode = isCashPayment ? 0 : getNextUniqueCode(db, data.preferredUniqueCode);
      const baseAmount = data.amount;
      const totalTransferAmount = baseAmount + uniqueCode;

      const stmt = db.prepare(`
        INSERT INTO donations (
          code, donor_name, is_anonymous, category, class_or_batch, whatsapp,
          donation_type, package_summary, base_amount, unique_code, amount,
          payment_method, proof_url, prayer_message, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
      `);

      const result = stmt.run(
        code,
        data.donorName,
        data.isAnonymous ? 1 : 0,
        data.category,
        data.classOrBatch,
        data.whatsapp,
        data.donationType,
        data.packageSummary,
        baseAmount,
        uniqueCode,
        totalTransferAmount,
        data.paymentMethod,
        proofUrl,
        data.prayerMessage
      );

      return db
        .prepare("SELECT * FROM donations WHERE id = ?")
        .get(result.lastInsertRowid) as Record<string, unknown>;
    });

    return NextResponse.json(
      {
        donation: mapDonationRow(createdRow),
        message: "Pengajuan donasi berhasil dicatat dan menunggu verifikasi panitia.",
      },
      { status: 201 }
    );
  } catch (error) {
    if (proofUrl) {
      deleteUploadedFileByUrl(proofUrl);
    }
    if (error instanceof UploadValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Failed to create donation:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan data donasi. Silakan coba lagi." },
      { status: 500 }
    );
  }
}

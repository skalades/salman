import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { getCampaignSettings, getDb } from "@/lib/db";
import {
  deleteUploadedFileByUrl,
  saveUploadedFile,
  UploadValidationError,
} from "@/lib/uploads";
import { settingsUpdateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdminSession();
  if (auth.response) {
    return auth.response;
  }
  return NextResponse.json({ settings: getCampaignSettings() });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdminSession();
  if (auth.response) {
    return auth.response;
  }

  const newlyUploadedUrls: string[] = [];

  try {
    const current = getCampaignSettings();
    const contentType = request.headers.get("content-type") ?? "";
    let rawBody: Record<string, unknown> = {};
    let qrisImageUrl = current.qrisImageUrl;
    let heroImageUrl = current.heroImageUrl;
    let logoImageUrl = current.logoImageUrl;
    let qrisFile: File | null = null;
    let heroFile: File | null = null;
    let logoFile: File | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const rawTarget = String(formData.get("targetAmount") ?? "").trim();
      rawBody = {
        mosqueName: String(formData.get("mosqueName") ?? current.mosqueName),
        schoolName: String(formData.get("schoolName") ?? current.schoolName),
        tagline: String(formData.get("tagline") ?? current.tagline),
        description: String(formData.get("description") ?? current.description),
        targetAmount: rawTarget === "" ? null : Number(rawTarget),
        bankName: String(formData.get("bankName") ?? current.bankName),
        bankAccountNumber: String(formData.get("bankAccountNumber") ?? current.bankAccountNumber),
        bankAccountHolder: String(formData.get("bankAccountHolder") ?? current.bankAccountHolder),
        committeeAddress: String(formData.get("committeeAddress") ?? current.committeeAddress),
        committeePhone: String(formData.get("committeePhone") ?? current.committeePhone),
        committeeEmail: String(formData.get("committeeEmail") ?? current.committeeEmail),
      };

      if (formData.get("clearQris") === "true") qrisImageUrl = "";
      if (formData.get("clearHero") === "true") heroImageUrl = "";
      if (formData.get("clearLogo") === "true") logoImageUrl = "";

      const qFile = formData.get("qrisFile");
      if (qFile instanceof File && qFile.size > 0) qrisFile = qFile;
      const hFile = formData.get("heroFile");
      if (hFile instanceof File && hFile.size > 0) heroFile = hFile;
      const lFile = formData.get("logoFile");
      if (lFile instanceof File && lFile.size > 0) logoFile = lFile;
    } else {
      rawBody = (await request.json()) as Record<string, unknown>;
    }

    const parsed = settingsUpdateSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Pengaturan kampanye tidak valid." },
        { status: 400 }
      );
    }

    if (qrisFile) {
      const saved = await saveUploadedFile(qrisFile, "qris", false);
      newlyUploadedUrls.push(saved.url);
      qrisImageUrl = saved.url;
    }
    if (heroFile) {
      const saved = await saveUploadedFile(heroFile, "masjid", false);
      newlyUploadedUrls.push(saved.url);
      heroImageUrl = saved.url;
    }
    if (logoFile) {
      const saved = await saveUploadedFile(logoFile, "logo", false);
      newlyUploadedUrls.push(saved.url);
      logoImageUrl = saved.url;
    }

    const s = parsed.data;
    const db = getDb();
    db.prepare(`
      UPDATE campaign_settings
      SET mosque_name = ?, school_name = ?, tagline = ?, description = ?, target_amount = ?,
          bank_name = ?, bank_account_number = ?, bank_account_holder = ?,
          qris_image_url = ?, hero_image_url = ?, logo_image_url = ?,
          committee_address = ?, committee_phone = ?, committee_email = ?,
          updated_at = datetime('now')
      WHERE id = 1
    `).run(
      s.mosqueName,
      s.schoolName,
      s.tagline,
      s.description,
      s.targetAmount,
      s.bankName,
      s.bankAccountNumber,
      s.bankAccountHolder,
      qrisImageUrl,
      heroImageUrl,
      logoImageUrl,
      s.committeeAddress,
      s.committeePhone,
      s.committeeEmail
    );

    // Clean up old replaced or cleared files after DB update succeeds.
    if (current.qrisImageUrl && current.qrisImageUrl !== qrisImageUrl) {
      deleteUploadedFileByUrl(current.qrisImageUrl);
    }
    if (current.heroImageUrl && current.heroImageUrl !== heroImageUrl) {
      deleteUploadedFileByUrl(current.heroImageUrl);
    }
    if (current.logoImageUrl && current.logoImageUrl !== logoImageUrl) {
      deleteUploadedFileByUrl(current.logoImageUrl);
    }

    return NextResponse.json({
      settings: getCampaignSettings(),
      message: "Pengaturan kampanye berhasil disimpan.",
    });
  } catch (error) {
    for (const url of newlyUploadedUrls) {
      deleteUploadedFileByUrl(url);
    }
    if (error instanceof UploadValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Settings update failed:", error);
    return NextResponse.json({ error: "Gagal menyimpan pengaturan." }, { status: 500 });
  }
}

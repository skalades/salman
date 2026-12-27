import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { getDb, listDisbursements } from "@/lib/db";
import {
  deleteUploadedFileByUrl,
  saveUploadedFile,
  UploadValidationError,
} from "@/lib/uploads";
import { disbursementSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdminSession();
  if (auth.response) {
    return auth.response;
  }
  return NextResponse.json({ disbursements: listDisbursements() });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminSession();
  if (auth.response) {
    return auth.response;
  }

  let receiptUrl = "";

  try {
    const contentType = request.headers.get("content-type") ?? "";
    let rawBody: Record<string, unknown> = {};
    let receiptFile: File | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      rawBody = {
        title: String(formData.get("title") ?? ""),
        category: String(formData.get("category") ?? "Material Bangunan"),
        vendorName: String(formData.get("vendorName") ?? ""),
        amount: formData.get("amount"),
        spentAt: String(formData.get("spentAt") ?? ""),
        notes: String(formData.get("notes") ?? ""),
      };
      const file = formData.get("receiptFile");
      if (file instanceof File && file.size > 0) {
        receiptFile = file;
      }
    } else {
      rawBody = (await request.json()) as Record<string, unknown>;
    }

    const parsed = disbursementSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data pengeluaran tidak valid." },
        { status: 400 }
      );
    }

    if (receiptFile) {
      const saved = await saveUploadedFile(receiptFile, "nota", true);
      receiptUrl = saved.url;
    }

    const d = parsed.data;
    const db = getDb();
    db.prepare(`
      INSERT INTO disbursements (title, category, vendor_name, amount, spent_at, notes, receipt_url)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(d.title, d.category, d.vendorName, d.amount, d.spentAt, d.notes, receiptUrl);

    return NextResponse.json({ disbursements: listDisbursements() }, { status: 201 });
  } catch (error) {
    if (receiptUrl) {
      deleteUploadedFileByUrl(receiptUrl);
    }
    if (error instanceof UploadValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Disbursement creation failed:", error);
    return NextResponse.json({ error: "Gagal mencatat pengeluaran dana." }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { getNextUniqueCode } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const nextUniqueCode = getNextUniqueCode();
    return NextResponse.json({ nextUniqueCode });
  } catch (error) {
    console.error("Failed to compute next unique code:", error);
    return NextResponse.json({ nextUniqueCode: 1 }, { status: 200 });
  }
}

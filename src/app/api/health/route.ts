import { NextResponse } from "next/server";
import { checkDbHealth } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const healthy = checkDbHealth();
    if (!healthy) {
      return NextResponse.json(
        { status: "error", timestamp: new Date().toISOString() },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }
    return NextResponse.json(
      { status: "ok", timestamp: new Date().toISOString() },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Health check failed:", error);
    return NextResponse.json(
      { status: "error", timestamp: new Date().toISOString() },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}

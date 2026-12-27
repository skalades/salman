import { NextResponse } from "next/server";
import {
  getCampaignSettings,
  getCampaignTotals,
  listDisbursements,
  listMilestones,
  listPublicVerifiedDonations,
  listWakafPackages,
} from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({
      settings: getCampaignSettings(),
      totals: getCampaignTotals(),
      milestones: listMilestones(),
      packages: listWakafPackages(true),
      verifiedDonations: listPublicVerifiedDonations(),
      disbursements: listDisbursements(),
    });
  } catch (error) {
    console.error("Failed to load public overview:", error);
    return NextResponse.json(
      { error: "Gagal memuat data kampanye pembangunan masjid." },
      { status: 500 }
    );
  }
}

import React from "react";
import { LandingShell } from "@/components/landing/LandingShell";
import {
  getCampaignSettings,
  getCampaignTotals,
  listDisbursements,
  listMilestones,
  listPublicVerifiedDonations,
  listWakafPackages,
} from "@/lib/db";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const initialData = {
    settings: getCampaignSettings(),
    totals: getCampaignTotals(),
    milestones: listMilestones(),
    packages: listWakafPackages(true),
    verifiedDonations: listPublicVerifiedDonations(),
    disbursements: listDisbursements(),
  };

  return <LandingShell initialData={initialData} />;
}

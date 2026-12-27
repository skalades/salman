"use client";

import React, { useCallback, useState } from "react";
import { ToastBanner, type ToastMessage } from "@/components/shared/Toast";
import { withBasePath } from "@/lib/paths";
import { DonationDrawer } from "./DonationDrawer";
import { Footer } from "./Footer";
import { HeroSection } from "./HeroSection";
import { InteractiveHubSection, type HubTabId } from "./InteractiveHubSection";
import { Navbar } from "./Navbar";
import { VerifiedDonorTicker } from "./VerifiedDonorTicker";
import type {
  CalculatorTransferPayload,
  DonationPrefill,
  DonationRecord,
  PublicOverviewResponse,
} from "@/lib/types";

interface LandingShellProps {
  initialData: PublicOverviewResponse;
}

export function LandingShell({ initialData }: LandingShellProps) {
  const [data, setData] = useState<PublicOverviewResponse>(initialData);
  const [loadingOverview, setLoadingOverview] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string>("");
  const [activeHubTab, setActiveHubTab] = useState<HubTabId>("progres");
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [prefill, setPrefill] = useState<DonationPrefill | null>(null);
  const [latestSubmittedCode, setLatestSubmittedCode] = useState<string>("");
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((text: string, tone: "success" | "error" = "success") => {
    setToast({ id: Date.now(), text, tone });
  }, []);

  const refreshOverview = useCallback(async () => {
    setLoadingOverview(true);
    setLoadError("");
    try {
      const response = await fetch(withBasePath("/api/public/overview"), { cache: "no-store" });
      if (!response.ok) {
        throw new Error("Server belum merespons data terbaru.");
      }
      const next = (await response.json()) as PublicOverviewResponse;
      setData(next);
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Gagal memuat pembaruan laporan transparansi."
      );
    } finally {
      setLoadingOverview(false);
    }
  }, []);

  function jumpToHub(tab: HubTabId) {
    setActiveHubTab(tab);
    const el = document.getElementById("eksplorasi");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handleQuickDonate(amount: number) {
    setPrefill({
      amount,
      donationType: "infaq_umum",
      packageSummary: "",
      nonce: Date.now(),
    });
    setDrawerOpen(true);
  }

  function handleApplyCalculator(payload: CalculatorTransferPayload) {
    setPrefill({
      amount: payload.amount,
      donationType: payload.donationType,
      packageSummary: payload.packageSummary,
      classOrBatch: payload.classOrBatch,
      nonce: Date.now(),
    });
    setDrawerOpen(true);
  }

  function handleSupportMilestone(milestoneTitle: string) {
    setPrefill({
      donationType: "infaq_umum",
      prayerMessage: `Dukungan untuk: ${milestoneTitle}`,
      nonce: Date.now(),
    });
    setDrawerOpen(true);
  }

  function handleDonationCreated(donation: DonationRecord) {
    setLatestSubmittedCode(donation.code);
    void refreshOverview();
  }

  function handleTrackCode(code: string) {
    setLatestSubmittedCode(code);
    jumpToHub("lacak");
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main-content" className="skip-link">
        Langsung ke konten utama
      </a>

      <div className="sticky top-0 z-40">
        <Navbar
          settings={data.settings}
          activeHubTab={activeHubTab}
          onJumpToHub={jumpToHub}
          onOpenDonate={() => setDrawerOpen(true)}
        />

        <VerifiedDonorTicker
          donations={data.verifiedDonations}
          onSelectTransparency={() => jumpToHub("transparansi")}
        />
      </div>

      <main id="main-content" tabIndex={-1} className="flex-1">
        <HeroSection
          settings={data.settings}
          totals={data.totals}
          onQuickDonate={handleQuickDonate}
          onJumpToHub={jumpToHub}
        />

        <InteractiveHubSection
          activeTab={activeHubTab}
          onTabChange={setActiveHubTab}
          totals={data.totals}
          milestones={data.milestones}
          packages={data.packages}
          donations={data.verifiedDonations}
          disbursements={data.disbursements}
          loadingOverview={loadingOverview}
          loadError={loadError}
          latestSubmittedCode={latestSubmittedCode}
          onRetryOverview={refreshOverview}
          onSupportMilestone={handleSupportMilestone}
          onApplyCalculator={handleApplyCalculator}
        />
      </main>

      <Footer settings={data.settings} onOpenDonate={() => setDrawerOpen(true)} />

      <DonationDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        settings={data.settings}
        prefill={prefill}
        onDonationCreated={handleDonationCreated}
        onTrackCode={handleTrackCode}
        onNotify={notify}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

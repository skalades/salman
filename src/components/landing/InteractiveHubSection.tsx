"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  CheckMarkIcon,
  DisbursementIcon,
  DonationsLedgerIcon,
  DownloadLedgerIcon,
  ExternalLinkIcon,
  MilestoneTowerIcon,
  MinusIcon,
  PlusIcon,
  PrintReceiptIcon,
  SearchLensIcon,
  UsersGroupIcon,
  WakafBoxIcon,
} from "@/components/icons/ArchitecturalIcons";
import {
  AnimatedNumber,
  ScrollReveal,
  SlidingTabs,
  type SlidingTabItem,
} from "@/components/shared/InteractiveMotion";
import { Modal } from "@/components/shared/Modal";
import { DonationStatusBadge, MilestoneStatusBadge } from "@/components/shared/StatusBadge";
import { withBasePath } from "@/lib/paths";
import {
  DONATION_TYPE_LABELS,
  DONOR_CATEGORY_LABELS,
  formatIndonesianDate,
  formatIndonesianDateTime,
  formatRupiah,
  formatUniqueCode,
  triggerCsvDownload,
} from "@/lib/format";
import type {
  CalculatorTransferPayload,
  CampaignTotals,
  ConstructionMilestone,
  DisbursementRecord,
  DonationStatus,
  DonationType,
  DonorCategory,
  PublicDonationRecord,
  WakafPackage,
} from "@/lib/types";

export type HubTabId = "progres" | "wakaf" | "transparansi" | "lacak";

interface TrackedDonation {
  code: string;
  displayName: string;
  category: DonorCategory;
  classOrBatch: string;
  donationType: DonationType;
  packageSummary: string;
  baseAmount: number;
  uniqueCode: number;
  amount: number;
  paymentMethod: string;
  hasProof: boolean;
  prayerMessage: string;
  status: DonationStatus;
  adminNote: string;
  createdAt: string;
  verifiedAt: string | null;
}

interface InteractiveHubSectionProps {
  activeTab: HubTabId;
  onTabChange: (tab: HubTabId) => void;
  totals: CampaignTotals;
  milestones: ConstructionMilestone[];
  packages: WakafPackage[];
  donations: PublicDonationRecord[];
  disbursements: DisbursementRecord[];
  loadingOverview: boolean;
  loadError: string;
  latestSubmittedCode: string;
  onRetryOverview: () => void;
  onSupportMilestone: (title: string) => void;
  onApplyCalculator: (payload: CalculatorTransferPayload) => void;
}

const BLUEPRINT_ZONES = [
  {
    id: "struktur",
    code: "01",
    label: "Pondasi & Struktur",
    scope: "Galian, sloof, kolom beton bertulang, dan balok penyangga lantai ibadah utama.",
  },
  {
    id: "ruang-sholat",
    code: "02",
    label: "Ruang Sholat & Mihrab",
    scope: "Dinding, roster ventilasi silang tropis, lantai granit, dan area mihrab imam.",
  },
  {
    id: "atap-kubah",
    code: "03",
    label: "Atap Nusantara & Kubah",
    scope: "Rangka atap bertingkat pelindung hujan, plafon akustik, dan mahkota kubah.",
  },
  {
    id: "wudhu",
    code: "04",
    label: "Area Wudhu & Selasar",
    scope: "Tempat wudhu terpisah putra-putri, instalasi air bersih, dan selasar siswa.",
  },
];

const PATUNGAN_PRESETS = [10000, 25000, 50000, 100000];
const MEMBER_PRESETS = [20, 30, 36, 50];

export function InteractiveHubSection({
  activeTab,
  onTabChange,
  totals,
  milestones,
  packages,
  donations,
  disbursements,
  loadingOverview,
  loadError,
  latestSubmittedCode,
  onRetryOverview,
  onSupportMilestone,
  onApplyCalculator,
}: InteractiveHubSectionProps) {
  // Progres state
  const [selectedMilestoneIdx, setSelectedMilestoneIdx] = useState(0);
  const [selectedZoneId, setSelectedZoneId] = useState(BLUEPRINT_ZONES[0].id);

  // Wakaf Calculator state
  const [calcMode, setCalcMode] = useState<"material" | "patungan">(
    packages.length > 0 ? "material" : "patungan"
  );
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [memberCount, setMemberCount] = useState<number>(30);
  const [perMemberAmount, setPerMemberAmount] = useState<number>(25000);
  const [groupLabel, setGroupLabel] = useState<string>("");

  // Transparency state
  const [ledgerTab, setLedgerTab] = useState<"donatur" | "pengeluaran">("donatur");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<DonorCategory | "semua">("semua");
  const [receiptPreview, setReceiptPreview] = useState<DisbursementRecord | null>(null);

  // Track status state
  const [codeInput, setCodeInput] = useState("");
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackError, setTrackError] = useState("");
  const [trackResult, setTrackResult] = useState<TrackedDonation | null>(null);

  useEffect(() => {
    if (latestSubmittedCode) setCodeInput(latestSubmittedCode);
  }, [latestSubmittedCode]);

  const hubTabs: Array<SlidingTabItem<HubTabId>> = useMemo(
    () => [
      { id: "progres", label: "Progres Fisik", icon: <MilestoneTowerIcon size={16} /> },
      { id: "wakaf", label: "Kalkulator Wakaf", icon: <WakafBoxIcon size={16} /> },
      {
        id: "transparansi",
        label: "Transparansi Kas",
        icon: <DonationsLedgerIcon size={16} />,
        badge: donations.length + disbursements.length,
      },
      { id: "lacak", label: "Cek Status", icon: <SearchLensIcon size={16} /> },
    ],
    [donations.length, disbursements.length]
  );

  // Calculator derived values
  const materialSummary = useMemo(() => {
    const selectedItems = packages
      .map((pkg) => {
        const qty = quantities[pkg.id] ?? 0;
        return { pkg, qty, subtotal: qty * pkg.unitPrice };
      })
      .filter((entry) => entry.qty > 0);
    const total = selectedItems.reduce((sum, entry) => sum + entry.subtotal, 0);
    const summaryText = selectedItems
      .map((entry) => `${entry.qty} ${entry.pkg.unitLabel} ${entry.pkg.name}`)
      .join(", ");
    return { selectedItems, total, summaryText };
  }, [packages, quantities]);

  const patunganTotal = Math.max(0, memberCount) * Math.max(0, perMemberAmount);

  // Transparency filtered rows
  const filteredDonations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return donations.filter((item) => {
      if (categoryFilter !== "semua" && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.displayName.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.classOrBatch.toLowerCase().includes(q) ||
        item.packageSummary.toLowerCase().includes(q) ||
        item.prayerMessage.toLowerCase().includes(q)
      );
    });
  }, [donations, searchQuery, categoryFilter]);

  const filteredDisbursements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return disbursements;
    return disbursements.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.vendorName.toLowerCase().includes(q) ||
        item.notes.toLowerCase().includes(q)
    );
  }, [disbursements, searchQuery]);

  function adjustQty(packageId: number, delta: number) {
    setQuantities((prev) => ({
      ...prev,
      [packageId]: Math.max(0, Math.min(500, (prev[packageId] ?? 0) + delta)),
    }));
  }

  function handleExportCsv() {
    if (ledgerTab === "donatur") {
      if (filteredDonations.length === 0) return;
      triggerCsvDownload(
        "laporan-donatur-masjid-as-salman.csv",
        ["Kode", "Nama", "Kategori", "Kelas/Angkatan", "Jenis", "Rincian", "Nominal (Rp)", "Doa", "Tanggal"],
        filteredDonations.map((d) => [
          d.code,
          d.displayName,
          DONOR_CATEGORY_LABELS[d.category],
          d.classOrBatch,
          DONATION_TYPE_LABELS[d.donationType],
          d.packageSummary,
          d.amount,
          d.prayerMessage,
          d.verifiedAt ?? d.createdAt,
        ])
      );
      return;
    }
    if (filteredDisbursements.length === 0) return;
    triggerCsvDownload(
      "laporan-pengeluaran-masjid-as-salman.csv",
      ["Tanggal", "Pos Belanja", "Kategori", "Penyedia/Toko", "Nominal (Rp)", "Keterangan"],
      filteredDisbursements.map((item) => [
        item.spentAt,
        item.title,
        item.category,
        item.vendorName,
        item.amount,
        item.notes,
      ])
    );
  }

  async function handleTrackSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleaned = codeInput.trim().toUpperCase();
    if (!cleaned) {
      setTrackError("Masukkan kode donasi terlebih dahulu, misalnya ASM-20261216-XXXX.");
      setTrackResult(null);
      return;
    }
    setTrackLoading(true);
    setTrackError("");
    setTrackResult(null);
    try {
      const response = await fetch(
        withBasePath(`/api/donations/track?code=${encodeURIComponent(cleaned)}`)
      );
      const data = (await response.json()) as { donation?: TrackedDonation; error?: string };
      if (!response.ok || !data.donation) {
        throw new Error(data.error || "Kode donasi tidak ditemukan.");
      }
      setTrackResult(data.donation);
    } catch (err) {
      setTrackError(err instanceof Error ? err.message : "Gagal memeriksa status donasi.");
    } finally {
      setTrackLoading(false);
    }
  }

  const activeMilestone = milestones[selectedMilestoneIdx] ?? milestones[0] ?? null;
  const activeZone = BLUEPRINT_ZONES.find((z) => z.id === selectedZoneId) ?? BLUEPRINT_ZONES[0];

  return (
    <section
      id="eksplorasi"
      className="border-t border-[var(--border-subtle)] bg-[var(--bg-recessed)]/65 py-9 sm:py-16"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="flex flex-col items-center text-center">
            <h2 className="type-section font-display font-semibold text-[var(--ink-primary)]">
              Pantau & Hitung Kontribusi
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--ink-muted)] sm:text-base">
              Semua informasi pembangunan, kalkulator wakaf, buku kas terbuka, dan cek kode donasi dalam satu ruang ringkas.
            </p>

            {/* Mobile 2x2 Hub Navigation (all tabs visible without horizontal cut-off) */}
            <div
              role="tablist"
              aria-label="Menu informasi pembangunan"
              className="mt-5 grid w-full grid-cols-2 gap-1.5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-1.5 shadow-xs sm:hidden"
            >
              {hubTabs.map((item) => {
                const active = item.id === activeTab;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-controls={`hub-panel-${item.id}`}
                    onClick={() => onTabChange(item.id)}
                    className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold transition-colors ${
                      active
                        ? "bg-[var(--brand-primary)] text-[var(--brand-on-primary)] shadow-xs"
                        : "text-[var(--ink-secondary)] hover:bg-[var(--bg-recessed)]"
                    }`}
                  >
                    {item.icon}
                    <span className="truncate">
                      {item.id === "transparansi" ? "Transparansi" : item.label}
                    </span>
                    {item.badge !== undefined && item.badge !== 0 && (
                      <span
                        className={`tabular-nums rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                          active
                            ? "bg-[var(--brand-on-primary)]/20 text-[var(--brand-on-primary)]"
                            : "bg-[var(--bg-recessed)] text-[var(--ink-secondary)]"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Tablet / Desktop Sliding Tabs */}
            <div className="mt-6 hidden w-full justify-center sm:flex">
              <SlidingTabs
                items={hubTabs}
                value={activeTab}
                onChange={onTabChange}
                ariaLabel="Menu informasi pembangunan"
                idPrefix="hub"
              />
            </div>
          </div>

          <div className="mt-7">
            {/* TAB 1: PROGRES FISIK */}
            {activeTab === "progres" && (
              <div
                key="hub-progres"
                id="hub-panel-progres"
                role="tabpanel"
                aria-labelledby="hub-tab-progres"
                className="animate-tab-panel"
              >
                {milestones.length > 0 && activeMilestone ? (
                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
                      {milestones.map((item, idx) => {
                        const selected = idx === selectedMilestoneIdx;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setSelectedMilestoneIdx(idx)}
                            className={`interactive-card rounded-2xl border p-4 text-left ${
                              selected
                                ? "border-[var(--brand-primary)] bg-[var(--bg-surface)] shadow-sm"
                                : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/65 hover:bg-[var(--bg-surface)]"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-display text-base font-semibold text-[var(--ink-primary)]">
                                {String(idx + 1).padStart(2, "0")}. {item.title}
                              </span>
                              <span className="tabular-nums rounded-full bg-[var(--brand-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--brand-primary)]">
                                {item.progressPercent}%
                              </span>
                            </div>
                            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-recessed)]">
                              <div
                                className="h-full rounded-full bg-[var(--brand-primary)] transition-all duration-500"
                                style={{ width: `${item.progressPercent}%` }}
                              />
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="surface-card-elevated p-5 sm:p-6 lg:col-span-7">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <MilestoneStatusBadge status={activeMilestone.status} />
                        <span className="text-xs text-[var(--ink-muted)]">
                          Diperbarui {formatIndonesianDate(activeMilestone.updatedAt)}
                        </span>
                      </div>
                      <h3 className="mt-3 font-display text-2xl font-semibold text-[var(--ink-primary)]">
                        {activeMilestone.title}
                      </h3>
                      {activeMilestone.photoUrl && (
                        <img
                          src={withBasePath(activeMilestone.photoUrl)}
                          alt={`Dokumentasi ${activeMilestone.title}`}
                          width={640}
                          height={360}
                          loading="lazy"
                          className="mt-4 aspect-[16/9] w-full rounded-xl object-cover"
                        />
                      )}
                      <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                        {activeMilestone.summary || "Belum ada catatan rincian lapangan."}
                      </p>
                      <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-4">
                        <div>
                          <p className="text-xs text-[var(--ink-muted)]">Estimasi Anggaran RAB</p>
                          <p className="tabular-nums font-display text-xl font-bold text-[var(--ink-primary)]">
                            {activeMilestone.estimatedCost !== null
                              ? formatRupiah(activeMilestone.estimatedCost)
                              : "Menyusul"}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSupportMilestone(activeMilestone.title)}
                          className="interactive-pill inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-5 text-sm font-semibold text-[var(--brand-on-primary)]"
                        >
                          <span>Dukung Tahap Ini</span>
                          <ArrowRightIcon size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="surface-card-elevated p-5 sm:p-7">
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      {BLUEPRINT_ZONES.map((zone) => {
                        const active = zone.id === activeZone.id;
                        return (
                          <button
                            key={zone.id}
                            type="button"
                            onClick={() => setSelectedZoneId(zone.id)}
                            className={`interactive-card rounded-2xl border p-4 text-left ${
                              active
                                ? "border-[var(--brand-primary)] bg-[var(--brand-soft)] shadow-xs"
                                : "border-[var(--border-subtle)] bg-[var(--bg-ground)] hover:bg-[var(--bg-surface)]"
                            }`}
                          >
                            <span
                              className={`tabular-nums inline-flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold ${
                                active
                                  ? "bg-[var(--brand-primary)] text-[var(--brand-on-primary)]"
                                  : "bg-[var(--bg-surface)] text-[var(--ink-muted)]"
                              }`}
                            >
                              {zone.code}
                            </span>
                            <p className="mt-2.5 font-display text-base font-semibold leading-snug text-[var(--ink-primary)]">
                              {zone.label}
                            </p>
                          </button>
                        );
                      })}
                    </div>

                    <div
                      key={activeZone.id}
                      className="animate-tab-panel mt-5 flex flex-col gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-ground)] p-5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="max-w-xl">
                        <p className="text-xs font-semibold text-[var(--accent-brass)]">
                          Zona {activeZone.code} · Kerangka Arsitektur
                        </p>
                        <h3 className="mt-1 font-display text-xl font-semibold text-[var(--ink-primary)]">
                          {activeZone.label}
                        </h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                          {activeZone.scope}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => onSupportMilestone(activeZone.label)}
                          className="interactive-pill inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-5 text-sm font-semibold text-[var(--brand-on-primary)]"
                        >
                          <span>Dukung Zona Ini</span>
                          <ArrowRightIcon size={15} />
                        </button>
                        <Link
                          href="/admin"
                          className="inline-flex min-h-[44px] items-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-4 text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                        >
                          Input Progres
                        </Link>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: KALKULATOR WAKAF & PATUNGAN */}
            {activeTab === "wakaf" && (
              <div
                key="hub-wakaf"
                id="hub-panel-wakaf"
                role="tabpanel"
                aria-labelledby="hub-tab-wakaf"
                className="animate-tab-panel space-y-5"
              >
                <div className="flex justify-center">
                  <SlidingTabs
                    items={[
                      { id: "patungan", label: "Patungan Kelas / Angkatan", icon: <UsersGroupIcon size={15} /> },
                      { id: "material", label: "Wakaf Material RAB", icon: <WakafBoxIcon size={15} /> },
                    ]}
                    value={calcMode}
                    onChange={setCalcMode}
                    ariaLabel="Mode kalkulator"
                    idPrefix="calc"
                  />
                </div>

                {calcMode === "patungan" ? (
                  <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
                    <div className="surface-card space-y-5 p-5 sm:p-6 lg:col-span-7">
                      <div>
                        <label htmlFor="hub-group" className="block text-xs font-semibold text-[var(--ink-muted)]">
                          Nama Kelas / Angkatan (Opsional)
                        </label>
                        <input
                          id="hub-group"
                          type="text"
                          value={groupLabel}
                          onChange={(e) => setGroupLabel(e.target.value)}
                          placeholder="Contoh: XII TKJ 2 atau Alumni 2019"
                          className="field-input mt-1.5"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between">
                          <label htmlFor="hub-members" className="text-xs font-semibold text-[var(--ink-muted)]">
                            Jumlah Anggota
                          </label>
                          <span className="tabular-nums text-sm font-bold text-[var(--brand-primary)]">
                            {memberCount} orang
                          </span>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          {MEMBER_PRESETS.map((n) => (
                            <button
                              key={n}
                              type="button"
                              onClick={() => setMemberCount(n)}
                              className={`interactive-pill tabular-nums min-h-[38px] rounded-lg border px-3 text-xs font-semibold ${
                                memberCount === n
                                  ? "border-[var(--brand-primary)] bg-[var(--brand-soft)] text-[var(--brand-primary)]"
                                  : "border-[var(--border-subtle)] bg-[var(--bg-ground)] text-[var(--ink-secondary)]"
                              }`}
                            >
                              {n} orang
                            </button>
                          ))}
                          <input
                            id="hub-members"
                            type="range"
                            aria-label="Geser jumlah anggota"
                            min={1}
                            max={100}
                            value={Math.min(100, memberCount)}
                            onChange={(e) => setMemberCount(Number(e.target.value))}
                            className="h-2 min-w-[120px] flex-1 accent-[var(--brand-primary)]"
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="hub-per-person" className="block text-xs font-semibold text-[var(--ink-muted)]">
                          Iuran per Orang
                        </label>
                        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                          {PATUNGAN_PRESETS.map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => setPerMemberAmount(preset)}
                              className={`interactive-pill tabular-nums min-h-[42px] rounded-xl border text-xs font-bold ${
                                perMemberAmount === preset
                                  ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-[var(--brand-on-primary)]"
                                  : "border-[var(--border-subtle)] bg-[var(--bg-ground)] text-[var(--ink-primary)]"
                              }`}
                            >
                              {formatRupiah(preset)}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div
                      className="flex flex-col justify-between rounded-2xl p-6 lg:col-span-5"
                      style={{
                        backgroundColor: "var(--bg-sanctuary)",
                        color: "var(--ink-on-sanctuary)",
                        boxShadow: "var(--shadow-md)",
                      }}
                    >
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide opacity-75">
                          Total Patungan Kolektif
                        </p>
                        <p className="mt-2 font-display text-4xl font-bold text-[#f2c86b]">
                          <AnimatedNumber value={patunganTotal} formatter={formatRupiah} />
                        </p>
                        <p className="mt-2 text-sm opacity-85">
                          {groupLabel.trim() ? `${groupLabel.trim()} · ` : ""}
                          {memberCount} orang × {formatRupiah(perMemberAmount)}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={patunganTotal < 1000}
                        onClick={() => {
                          const clean = groupLabel.trim();
                          onApplyCalculator({
                            amount: patunganTotal,
                            donationType: "patungan_kelas",
                            packageSummary: clean
                              ? `Patungan ${clean}: ${memberCount} orang × ${formatRupiah(perMemberAmount)}`
                              : `Patungan kolektif: ${memberCount} orang × ${formatRupiah(perMemberAmount)}`,
                            classOrBatch: clean,
                          });
                        }}
                        className="interactive-pill mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#f2c86b] px-5 text-sm font-bold text-[#0b1f17] hover:bg-[#f7d78a] disabled:opacity-45"
                      >
                        <span>Salurkan Patungan Ini</span>
                        <ArrowRightIcon size={16} />
                      </button>
                    </div>
                  </div>
                ) : packages.length === 0 ? (
                  <div className="surface-card flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
                    <div>
                      <h3 className="font-display text-xl font-semibold text-[var(--ink-primary)]">
                        Paket material RAB belum ditetapkan panitia
                      </h3>
                      <p className="mt-1 text-sm text-[var(--ink-muted)]">
                        Harga satuan material (semen, keramik, besi) diinput panitia agar sesuai RAB resmi.
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setCalcMode("patungan")}
                        className="interactive-pill min-h-[44px] rounded-xl bg-[var(--brand-primary)] px-4 text-sm font-semibold text-[var(--brand-on-primary)]"
                      >
                        Pakai Patungan Kelas
                      </button>
                      <Link
                        href="/admin"
                        className="inline-flex min-h-[44px] items-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-ground)] px-4 text-sm font-semibold"
                      >
                        Atur RAB
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
                    <div className="surface-card divide-y divide-[var(--border-subtle)] overflow-hidden lg:col-span-8">
                      {packages.map((pkg) => {
                        const qty = quantities[pkg.id] ?? 0;
                        return (
                          <div
                            key={pkg.id}
                            className={`flex flex-wrap items-center justify-between gap-3 p-4 transition-colors ${
                              qty > 0 ? "bg-[var(--brand-soft)]/35" : ""
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="font-display text-base font-semibold text-[var(--ink-primary)]">
                                {pkg.name}
                              </p>
                              <p className="tabular-nums text-xs font-semibold text-[var(--accent-brass)]">
                                {formatRupiah(pkg.unitPrice)} / {pkg.unitLabel}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={qty === 0}
                                onClick={() => adjustQty(pkg.id, -1)}
                                aria-label={`Kurangi ${pkg.name}`}
                                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-ground)] disabled:opacity-40"
                              >
                                <MinusIcon size={15} />
                              </button>
                              <span className="tabular-nums w-8 text-center text-sm font-bold">
                                {qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => adjustQty(pkg.id, 1)}
                                aria-label={`Tambah ${pkg.name}`}
                                className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-primary)] text-[var(--brand-on-primary)]"
                              >
                                <PlusIcon size={15} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="surface-card-elevated p-5 lg:col-span-4">
                      <p className="text-xs font-semibold text-[var(--ink-muted)]">Total Wakaf Material</p>
                      <p className="mt-1 font-display text-3xl font-bold text-[var(--accent-brass)]">
                        <AnimatedNumber value={materialSummary.total} formatter={formatRupiah} />
                      </p>
                      <button
                        type="button"
                        disabled={materialSummary.total < 1000}
                        onClick={() =>
                          onApplyCalculator({
                            amount: materialSummary.total,
                            donationType: "wakaf_material",
                            packageSummary: materialSummary.summaryText,
                          })
                        }
                        className="interactive-pill mt-4 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 text-sm font-semibold text-[var(--brand-on-primary)] disabled:opacity-45"
                      >
                        <span>Salurkan Wakaf</span>
                        <ArrowRightIcon size={15} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: TRANSPARANSI KAS */}
            {activeTab === "transparansi" && (
              <div
                key="hub-transparansi"
                id="hub-panel-transparansi"
                role="tabpanel"
                aria-labelledby="hub-tab-transparansi"
                className="animate-tab-panel space-y-4"
              >
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
                  <div className="surface-card col-span-2 p-3.5 sm:col-span-1 sm:p-4">
                    <p className="text-xs font-semibold text-[var(--ink-muted)]">Pemasukan Terverifikasi</p>
                    <p className="tabular-nums mt-1 font-display text-xl font-bold text-[var(--brand-primary)] sm:text-2xl">
                      {formatRupiah(totals.verifiedTotal)}
                    </p>
                  </div>
                  <div className="surface-card p-3.5 sm:p-4">
                    <p className="text-xs font-semibold text-[var(--ink-muted)]">Belanja Tersalurkan</p>
                    <p className="tabular-nums mt-1 font-display text-xl font-bold text-[var(--ink-primary)] sm:text-2xl">
                      {formatRupiah(totals.disbursedTotal)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--accent-brass-soft)] p-3.5 sm:p-4">
                    <p className="text-xs font-semibold text-[var(--accent-brass)]">Saldo Kas Aktif</p>
                    <p className="tabular-nums mt-1 font-display text-xl font-bold text-[var(--accent-brass)] sm:text-2xl">
                      {formatRupiah(totals.availableBalance)}
                    </p>
                  </div>
                </div>

                <div className="surface-card p-4 sm:p-5">
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <SlidingTabs
                      items={[
                        { id: "donatur", label: "Donatur", badge: donations.length },
                        { id: "pengeluaran", label: "Pengeluaran", badge: disbursements.length },
                      ]}
                      value={ledgerTab}
                      onChange={setLedgerTab}
                      ariaLabel="Sub-tab laporan kas"
                      idPrefix="ledger"
                      className="w-full justify-between md:w-auto"
                    />

                    <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
                      <div className="relative w-full sm:max-w-xs sm:flex-1">
                        <label htmlFor="hub-search" className="sr-only">
                          Cari catatan buku kas
                        </label>
                        <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[var(--ink-muted)]">
                          <SearchLensIcon size={15} />
                        </span>
                        <input
                          id="hub-search"
                          type="search"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder={
                            ledgerTab === "donatur" ? "Cari nama / kode..." : "Cari pos belanja..."
                          }
                          className="field-input min-h-[42px] pl-10 text-sm"
                        />
                      </div>

                      <div className="flex items-center gap-2">
                        {ledgerTab === "donatur" && (
                          <select
                            aria-label="Filter kategori donatur"
                            value={categoryFilter}
                            onChange={(e) => setCategoryFilter(e.target.value as DonorCategory | "semua")}
                            className="field-input min-h-[42px] min-w-0 flex-1 text-sm sm:w-auto sm:flex-none"
                          >
                            <option value="semua">Semua Kategori</option>
                            {(Object.keys(DONOR_CATEGORY_LABELS) as DonorCategory[]).map((cat) => (
                              <option key={cat} value={cat}>
                                {DONOR_CATEGORY_LABELS[cat]}
                              </option>
                            ))}
                          </select>
                        )}

                        <button
                          type="button"
                          disabled={
                            ledgerTab === "donatur"
                              ? filteredDonations.length === 0
                              : filteredDisbursements.length === 0
                          }
                          onClick={handleExportCsv}
                          className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-ground)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] disabled:opacity-45"
                        >
                          <DownloadLedgerIcon size={15} />
                          <span>CSV</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4">
                    {loadingOverview ? (
                      <div className="space-y-2 py-4">
                        <div className="h-12 animate-pulse rounded-xl bg-[var(--bg-recessed)]" />
                        <div className="h-12 animate-pulse rounded-xl bg-[var(--bg-recessed)]" />
                      </div>
                    ) : loadError ? (
                      <div role="alert" className="rounded-xl bg-[var(--status-danger-bg)] p-4 text-sm text-[var(--status-danger)]">
                        <p>{loadError}</p>
                        <button
                          type="button"
                          onClick={onRetryOverview}
                          className="mt-2 font-semibold underline"
                        >
                          Muat ulang
                        </button>
                      </div>
                    ) : ledgerTab === "donatur" ? (
                      filteredDonations.length === 0 ? (
                        <p className="rounded-xl bg-[var(--bg-ground)] p-6 text-center text-sm text-[var(--ink-muted)]">
                          {donations.length === 0
                            ? "Belum ada donasi terverifikasi yang tercatat di buku kas."
                            : "Tidak ada donatur yang sesuai dengan pencarian."}
                        </p>
                      ) : (
                        <div className="divide-y divide-[var(--border-subtle)]">
                          {filteredDonations.map((d) => (
                            <div
                              key={d.id}
                              className="flex items-start justify-between gap-3 py-3 sm:items-center sm:py-3.5"
                            >
                              <div className="min-w-0 flex-1">
                                <p className="truncate font-semibold text-[var(--ink-primary)]">
                                  {d.displayName}
                                </p>
                                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                                  {DONOR_CATEGORY_LABELS[d.category]}
                                  {d.classOrBatch ? ` · ${d.classOrBatch}` : ""} ·{" "}
                                  <span className="font-mono-code">{d.code}</span>
                                </p>
                                {d.prayerMessage && (
                                  <p className="mt-1 text-xs italic text-[var(--ink-muted)]">
                                    &ldquo;{d.prayerMessage}&rdquo;
                                  </p>
                                )}
                              </div>
                              <div className="shrink-0 text-right">
                                <p className="tabular-nums text-sm font-bold text-[var(--brand-primary)] sm:text-base">
                                  {formatRupiah(d.amount)}
                                </p>
                                <p className="mt-0.5 text-[11px] text-[var(--ink-muted)] sm:text-xs">
                                  {formatIndonesianDate(d.verifiedAt ?? d.createdAt)}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )
                    ) : filteredDisbursements.length === 0 ? (
                      <p className="rounded-xl bg-[var(--bg-ground)] p-6 text-center text-sm text-[var(--ink-muted)]">
                        {disbursements.length === 0
                          ? "Belum ada catatan pengeluaran pembangunan."
                          : "Tidak ada pos belanja yang cocok."}
                      </p>
                    ) : (
                      <div className="divide-y divide-[var(--border-subtle)]">
                        {filteredDisbursements.map((item) => (
                          <div
                            key={item.id}
                            className="flex flex-col justify-between gap-2 py-3.5 sm:flex-row sm:items-center"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold text-[var(--ink-primary)]">{item.title}</p>
                              <p className="text-xs text-[var(--ink-muted)]">
                                {formatIndonesianDate(item.spentAt)} · {item.category}
                                {item.vendorName ? ` · ${item.vendorName}` : ""}
                              </p>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="tabular-nums font-bold text-[var(--accent-brass)]">
                                {formatRupiah(item.amount)}
                              </span>
                              {item.receiptUrl && (
                                <button
                                  type="button"
                                  onClick={() => setReceiptPreview(item)}
                                  className="min-h-[36px] rounded-lg border border-[var(--border-default)] px-3 text-xs font-semibold text-[var(--brand-primary)]"
                                >
                                  Nota
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: CEK STATUS KODE */}
            {activeTab === "lacak" && (
              <div
                key="hub-lacak"
                id="hub-panel-lacak"
                role="tabpanel"
                aria-labelledby="hub-tab-lacak"
                className="animate-tab-panel mx-auto max-w-2xl"
              >
                <div className="surface-card-elevated p-5 sm:p-7">
                  <h3 className="font-display text-xl font-semibold text-[var(--ink-primary)]">
                    Lacak Verifikasi Donasi
                  </h3>
                  <p className="mt-1 text-sm text-[var(--ink-muted)]">
                    Masukkan kode pelacakan (misalnya <span className="font-mono-code">ASM-20261216-ABCD</span>) untuk melihat status pencatatan bendahara.
                  </p>

                  <form onSubmit={handleTrackSubmit} noValidate className="mt-4 flex flex-col gap-2.5 sm:flex-row">
                    <label htmlFor="hub-track-input" className="sr-only">
                      Kode Donasi
                    </label>
                    <input
                      id="hub-track-input"
                      type="text"
                      value={codeInput}
                      onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                      placeholder="ASM-20261216-XXXX"
                      className="field-input font-mono-code flex-1 font-bold uppercase tracking-wider"
                    />
                    <button
                      type="submit"
                      disabled={trackLoading}
                      className="interactive-pill inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] px-5 text-sm font-semibold text-[var(--brand-on-primary)] disabled:opacity-50"
                    >
                      <SearchLensIcon size={16} />
                      <span>{trackLoading ? "Memeriksa..." : "Periksa"}</span>
                    </button>
                  </form>

                  {trackError && (
                    <p
                      role="alert"
                      className="mt-3 rounded-xl bg-[var(--status-danger-bg)] p-3 text-sm font-medium text-[var(--status-danger)]"
                    >
                      {trackError}
                    </p>
                  )}

                  {trackResult && (
                    <div className="animate-tab-panel mt-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-ground)] p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3.5">
                        <p className="font-mono-code text-xl font-bold text-[var(--brand-primary)]">
                          {trackResult.code}
                        </p>
                        <DonationStatusBadge status={trackResult.status} />
                      </div>

                      <ol className="mt-3.5 grid grid-cols-1 gap-2 text-xs sm:grid-cols-3">
                        <li className="flex items-center gap-1.5 font-semibold text-[var(--status-success)]">
                          <CheckMarkIcon size={14} /> 1. Diterima
                        </li>
                        <li
                          className={`flex items-center gap-1.5 font-semibold ${
                            trackResult.status === "verified"
                              ? "text-[var(--status-success)]"
                              : "text-[var(--status-warning)]"
                          }`}
                        >
                          {trackResult.status === "verified" ? (
                            <CheckMarkIcon size={14} />
                          ) : (
                            <span className="h-2 w-2 rounded-full bg-current" />
                          )}
                          2. Verifikasi Bendahara
                        </li>
                        <li
                          className={`flex items-center gap-1.5 font-semibold ${
                            trackResult.status === "verified"
                              ? "text-[var(--status-success)]"
                              : "text-[var(--ink-muted)]"
                          }`}
                        >
                          {trackResult.status === "verified" ? (
                            <CheckMarkIcon size={14} />
                          ) : (
                            <span className="h-2 w-2 rounded-full bg-current opacity-40" />
                          )}
                          3. Buku Kas Publik
                        </li>
                      </ol>

                      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                        <div>
                          <dt className="text-xs text-[var(--ink-muted)]">Donatur</dt>
                          <dd className="font-semibold">{trackResult.displayName}</dd>
                        </div>
                        <div>
                          <dt className="text-xs text-[var(--ink-muted)]">Total Transfer</dt>
                          <dd className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono-code font-bold text-[var(--accent-brass)]">
                              {formatRupiah(trackResult.amount)}
                            </span>
                            {trackResult.uniqueCode > 0 && (
                              <span className="font-mono-code rounded-full bg-[var(--accent-brass-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--accent-brass)]">
                                Kode Unik #{formatUniqueCode(trackResult.uniqueCode)}
                              </span>
                            )}
                          </dd>
                        </div>
                        <div className="col-span-2 text-xs text-[var(--ink-muted)]">
                          Diajukan {formatIndonesianDateTime(trackResult.createdAt)} ·{" "}
                          {trackResult.paymentMethod}
                        </div>
                      </dl>

                      <div className="no-print mt-4 flex justify-end">
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold"
                        >
                          <PrintReceiptIcon size={14} />
                          <span>Cetak Bukti</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </ScrollReveal>
      </div>

      <Modal
        open={Boolean(receiptPreview)}
        onClose={() => setReceiptPreview(null)}
        title={receiptPreview ? `Nota Belanja: ${receiptPreview.title}` : "Nota Belanja"}
      >
        {receiptPreview && (
          <div className="space-y-3">
            <p className="text-sm text-[var(--ink-muted)]">
              {formatIndonesianDate(receiptPreview.spentAt)} · {formatRupiah(receiptPreview.amount)}
            </p>
            {receiptPreview.receiptUrl.endsWith(".pdf") ? (
              <a
                href={withBasePath(receiptPreview.receiptUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 text-sm font-semibold text-[var(--brand-on-primary)]"
              >
                <span>Buka PDF Nota</span>
                <ExternalLinkIcon size={15} />
              </a>
            ) : (
              <img
                src={withBasePath(receiptPreview.receiptUrl)}
                alt={`Nota ${receiptPreview.title}`}
                className="w-full rounded-xl border border-[var(--border-subtle)] object-contain"
              />
            )}
          </div>
        )}
      </Modal>
    </section>
  );
}

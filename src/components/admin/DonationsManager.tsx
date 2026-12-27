"use client";

import React, { useMemo, useState } from "react";
import {
  DownloadLedgerIcon,
  ExternalLinkIcon,
  PlusIcon,
  SearchLensIcon,
  TrashIcon,
} from "@/components/icons/ArchitecturalIcons";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Modal } from "@/components/shared/Modal";
import { DonationStatusBadge } from "@/components/shared/StatusBadge";
import {
  DONATION_STATUS_LABELS,
  DONATION_TYPE_LABELS,
  DONOR_CATEGORY_LABELS,
  formatIndonesianDateTime,
  formatRupiah,
  formatUniqueCode,
  triggerCsvDownload,
} from "@/lib/format";
import { withBasePath } from "@/lib/paths";
import type {
  CampaignTotals,
  DonationRecord,
  DonationStatus,
  DonationType,
  DonorCategory,
} from "@/lib/types";

interface DonationsManagerProps {
  donations: DonationRecord[];
  totals: CampaignTotals;
  onRefresh: () => Promise<void>;
  onNotify?: (text: string, tone?: "success" | "error") => void;
}

export function DonationsManager({
  donations,
  totals,
  onRefresh,
  onNotify,
}: DonationsManagerProps) {
  const [statusFilter, setStatusFilter] = useState<DonationStatus | "all">("all");
  const [search, setSearch] = useState<string>("");
  const [selected, setSelected] = useState<DonationRecord | null>(null);
  const [confirmDeleteTarget, setConfirmDeleteTarget] = useState<DonationRecord | null>(null);
  const [reviewNote, setReviewNote] = useState<string>("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>("");

  const [manualOpen, setManualOpen] = useState<boolean>(false);
  const [manualName, setManualName] = useState<string>("");
  const [manualAnon, setManualAnon] = useState<boolean>(false);
  const [manualCategory, setManualCategory] = useState<DonorCategory>("siswa");
  const [manualBatch, setManualBatch] = useState<string>("");
  const [manualType, setManualType] = useState<DonationType>("infaq_umum");
  const [manualAmount, setManualAmount] = useState<string>("");
  const [manualMethod, setManualMethod] = useState<string>("Tunai / Kotak Amal Sekolah");
  const [manualNote, setManualNote] = useState<string>("");
  const [savingManual, setSavingManual] = useState<boolean>(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return donations.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.code.toLowerCase().includes(q) ||
        item.donorName.toLowerCase().includes(q) ||
        item.classOrBatch.toLowerCase().includes(q) ||
        item.packageSummary.toLowerCase().includes(q) ||
        String(item.amount).includes(q) ||
        (item.uniqueCode > 0 &&
          (String(item.uniqueCode) === q || formatUniqueCode(item.uniqueCode).includes(q)))
      );
    });
  }, [donations, statusFilter, search]);

  async function updateDonationStatus(id: number, status: DonationStatus, note: string) {
    setBusyId(id);
    setErrorMsg("");
    try {
      const response = await fetch(withBasePath(`/api/admin/donations/${id}`), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, adminNote: note }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Gagal memperbarui status.");
      setSelected(null);
      onNotify?.(`Status donasi diperbarui menjadi ${DONATION_STATUS_LABELS[status]}.`);
      await onRefresh();
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Gagal memperbarui status.");
    } finally {
      setBusyId(null);
    }
  }

  async function executeDelete() {
    if (!confirmDeleteTarget) return;
    const id = confirmDeleteTarget.id;
    setBusyId(id);
    setErrorMsg("");
    try {
      const response = await fetch(withBasePath(`/api/admin/donations/${id}`), { method: "DELETE" });
      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        throw new Error(data.error || "Gagal menghapus catatan.");
      }
      setConfirmDeleteTarget(null);
      setSelected(null);
      onNotify?.("Catatan donasi telah dihapus.");
      await onRefresh();
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Gagal menghapus catatan.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleManualSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg("");
    setSavingManual(true);
    try {
      const response = await fetch(withBasePath("/api/admin/donations"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          donorName: manualName,
          isAnonymous: manualAnon,
          category: manualCategory,
          classOrBatch: manualBatch,
          donationType: manualType,
          amount: Number(manualAmount),
          paymentMethod: manualMethod,
          adminNote: manualNote || "Dicatat langsung oleh bendahara panitia.",
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Gagal menyimpan donasi tunai.");

      setManualOpen(false);
      setManualName("");
      setManualAnon(false);
      setManualBatch("");
      setManualAmount("");
      setManualNote("");
      onNotify?.("Donasi tunai/langsung berhasil dicatat sebagai Terverifikasi.");
      await onRefresh();
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Gagal menyimpan donasi tunai.");
    } finally {
      setSavingManual(false);
    }
  }

  function handleExport() {
    if (filtered.length === 0) return;
    triggerCsvDownload(
      "rekap-donasi-panitia-as-salman.csv",
      [
        "Kode",
        "Nama Asli",
        "Hamba Allah",
        "Kategori",
        "Kelas/Angkatan",
        "WhatsApp",
        "Jenis",
        "Rincian",
        "Nominal Dasar (Rp)",
        "Kode Unik",
        "Total Transfer (Rp)",
        "Metode",
        "Status",
        "Catatan Panitia",
        "Waktu",
      ],
      filtered.map((d) => [
        d.code,
        d.donorName,
        d.isAnonymous ? "Ya" : "Tidak",
        DONOR_CATEGORY_LABELS[d.category],
        d.classOrBatch,
        d.whatsapp,
        DONATION_TYPE_LABELS[d.donationType],
        d.packageSummary,
        d.baseAmount,
        d.uniqueCode > 0 ? formatUniqueCode(d.uniqueCode) : "-",
        d.amount,
        d.paymentMethod,
        DONATION_STATUS_LABELS[d.status],
        d.adminNote,
        d.createdAt,
      ])
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-xl">
          <h1 className="font-display text-2xl font-semibold text-[var(--ink-primary)] sm:text-3xl">
            Verifikasi Donasi Masuk
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Cocokkan bukti transfer dengan mutasi rekening sebelum memublikasikan ke buku kas. Saldo
            aktif:{" "}
            <strong className="tabular-nums text-[var(--brand-primary)]">
              {formatRupiah(totals.availableBalance)}
            </strong>
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:flex-wrap">
          <button
            type="button"
            onClick={() => setManualOpen(true)}
            className="interactive-pill inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-3.5 text-xs font-semibold text-[var(--brand-on-primary)] shadow-xs hover:bg-[var(--brand-primary-hover)] sm:px-4 sm:text-sm"
          >
            <PlusIcon size={16} />
            <span>Catat Tunai</span>
          </button>
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={handleExport}
            className="interactive-pill inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-recessed)] disabled:opacity-45 sm:px-4 sm:text-sm"
          >
            <DownloadLedgerIcon size={16} />
            <span>Unduh CSV</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-3.5 text-sm font-medium text-[var(--status-danger)]"
        >
          {errorMsg}
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="no-scrollbar flex flex-nowrap gap-2 overflow-x-auto pb-0.5 sm:flex-wrap"
          role="group"
          aria-label="Filter status verifikasi"
        >
          {(
            [
              { key: "all", label: `Semua (${donations.length})` },
              {
                key: "pending",
                label: `Menunggu (${donations.filter((d) => d.status === "pending").length})`,
              },
              {
                key: "verified",
                label: `Terverifikasi (${donations.filter((d) => d.status === "verified").length})`,
              },
              {
                key: "rejected",
                label: `Konfirmasi (${donations.filter((d) => d.status === "rejected").length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              aria-pressed={statusFilter === tab.key}
              className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                statusFilter === tab.key
                  ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-[var(--brand-on-primary)]"
                  : "border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-recessed)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <label htmlFor="admin-donation-search" className="sr-only">
            Cari donasi
          </label>
          <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[var(--ink-muted)]">
            <SearchLensIcon size={16} />
          </span>
          <input
            id="admin-donation-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode ASM, nama, atau kode unik..."
            className="field-input bg-[var(--bg-surface)] pl-10"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="surface-card p-6">
          <h2 className="font-display text-xl font-semibold text-[var(--ink-primary)]">
            {donations.length === 0
              ? "Belum ada donasi yang masuk"
              : "Tidak ada donasi pada filter ini"}
          </h2>
          <p className="mt-1.5 text-sm text-[var(--ink-muted)]">
            {donations.length === 0
              ? "Pengajuan donasi dari halaman publik akan muncul di sini, atau klik Catat Donasi Tunai untuk memasukkan infaq langsung."
              : "Ubah filter status atau kata kunci pencarian untuk melihat catatan lainnya."}
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {filtered.map((item) => (
              <article key={item.id} className="surface-card p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono-code text-xs font-bold text-[var(--brand-primary)]">
                      {item.code}
                    </p>
                    <p className="mt-0.5 font-semibold text-[var(--ink-primary)]">
                      {item.donorName}
                    </p>
                  </div>
                  <DonationStatusBadge status={item.status} />
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <p className="tabular-nums font-display text-lg font-bold text-[var(--ink-primary)]">
                    {formatRupiah(item.amount)}
                  </p>
                  {item.uniqueCode > 0 && (
                    <span className="font-mono-code rounded-full bg-[var(--accent-brass-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--accent-brass)]">
                      Kode Unik #{formatUniqueCode(item.uniqueCode)}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                  {item.paymentMethod} · {formatIndonesianDateTime(item.createdAt)}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelected(item);
                    setReviewNote(item.adminNote || "");
                  }}
                  className="mt-3 min-h-[44px] w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-ground)] text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-recessed)]"
                >
                  Periksa & Verifikasi
                </button>
              </article>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="surface-card hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-[var(--border-default)] bg-[var(--bg-subtle)] text-xs font-semibold text-[var(--ink-muted)]">
                  <tr>
                    <th className="px-4 py-3.5">Kode & Donatur</th>
                    <th className="px-4 py-3.5">Nominal & Metode</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {filtered.map((item) => (
                    <tr
                      key={item.id}
                      className="align-top transition-colors hover:bg-[var(--bg-ground)]/60"
                    >
                      <td className="px-4 py-3.5">
                        <p className="font-mono-code text-xs font-bold text-[var(--brand-primary)]">
                          {item.code}
                        </p>
                        <p className="mt-0.5 font-semibold text-[var(--ink-primary)]">
                          {item.donorName}
                          {item.isAnonymous && (
                            <span className="ml-1.5 text-xs font-normal text-[var(--ink-muted)]">
                              (Hamba Allah)
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                          {DONOR_CATEGORY_LABELS[item.category]}
                          {item.classOrBatch ? ` · ${item.classOrBatch}` : ""}
                          {item.whatsapp ? ` · WA: ${item.whatsapp}` : ""}
                        </p>
                        {item.packageSummary && (
                          <p className="mt-1 text-xs text-[var(--ink-muted)]">
                            {item.packageSummary}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="tabular-nums font-bold text-[var(--ink-primary)]">
                            {formatRupiah(item.amount)}
                          </p>
                          {item.uniqueCode > 0 && (
                            <span className="font-mono-code rounded-full bg-[var(--accent-brass-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--accent-brass)]">
                              +#{formatUniqueCode(item.uniqueCode)}
                            </span>
                          )}
                        </div>
                        {item.uniqueCode > 0 && (
                          <p className="tabular-nums mt-0.5 text-[11px] text-[var(--ink-muted)]">
                            Dasar {formatRupiah(item.baseAmount)} + Rp {item.uniqueCode}
                          </p>
                        )}
                        <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                          {item.paymentMethod} · {formatIndonesianDateTime(item.createdAt)}
                        </p>
                        <p className="mt-1 text-xs font-medium text-[var(--ink-secondary)]">
                          {item.proofUrl ? "Bukti transfer terlampir" : "Tanpa lampiran bukti"}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <DonationStatusBadge status={item.status} />
                        {item.adminNote && (
                          <p className="mt-1.5 max-w-[200px] text-xs text-[var(--ink-muted)]">
                            {item.adminNote}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setSelected(item);
                            setReviewNote(item.adminNote || "");
                          }}
                          className="min-h-[42px] rounded-xl border border-[var(--border-default)] bg-[var(--bg-ground)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
                        >
                          Periksa & Verifikasi
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Pemeriksaan Donasi ${selected.code}` : "Pemeriksaan Donasi"}
        maxWidthClass="max-w-2xl"
      >
        {selected && (
          <div className="space-y-5">
            <dl className="grid grid-cols-1 gap-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-ground)] p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-semibold text-[var(--ink-muted)]">Nama Asli</dt>
                <dd className="font-semibold text-[var(--ink-primary)]">{selected.donorName}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-[var(--ink-muted)]">Total Transfer Tepat</dt>
                <dd className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-code font-bold text-[var(--accent-brass)]">
                    {formatRupiah(selected.amount)}
                  </span>
                  {selected.uniqueCode > 0 && (
                    <span className="font-mono-code rounded-full bg-[var(--accent-brass-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--accent-brass)]">
                      Kode Unik #{formatUniqueCode(selected.uniqueCode)} (+Rp {selected.uniqueCode})
                    </span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-[var(--ink-muted)]">Metode & Jenis</dt>
                <dd className="text-[var(--ink-primary)]">
                  {selected.paymentMethod} ({DONATION_TYPE_LABELS[selected.donationType]})
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-[var(--ink-muted)]">Kontak WhatsApp</dt>
                <dd className="text-[var(--ink-primary)]">{selected.whatsapp || "Tidak diisi"}</dd>
              </div>
              {selected.prayerMessage && (
                <div className="sm:col-span-2">
                  <dt className="text-xs font-semibold text-[var(--ink-muted)]">Doa / Catatan</dt>
                  <dd className="text-[var(--ink-primary)]">{selected.prayerMessage}</dd>
                </div>
              )}
            </dl>

            <div>
              <p className="text-xs font-semibold text-[var(--ink-muted)]">
                Lampiran Bukti Transfer
              </p>
              {selected.proofUrl ? (
                selected.proofUrl.endsWith(".pdf") ? (
                  <a
                    href={withBasePath(selected.proofUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-ground)] px-4 text-sm font-semibold text-[var(--brand-primary)]"
                  >
                    <span>Buka Bukti PDF</span>
                    <ExternalLinkIcon size={15} />
                  </a>
                ) : (
                  <img
                    src={withBasePath(selected.proofUrl)}
                    alt={`Bukti transfer ${selected.code}`}
                    width={640}
                    height={420}
                    className="mt-2 max-h-[340px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-ground)] object-contain"
                  />
                )
              ) : (
                <p className="mt-1.5 rounded-xl border border-dashed border-[var(--border-default)] bg-[var(--bg-ground)] p-4 text-sm text-[var(--ink-muted)]">
                  Donatur tidak melampirkan berkas bukti transfer.
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="admin-review-note"
                className="block text-sm font-semibold text-[var(--ink-primary)]"
              >
                Catatan Verifikasi Panitia (terlihat saat donatur melacak kode)
              </label>
              <textarea
                id="admin-review-note"
                rows={2}
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder="Contoh: Mutasi diterima di rekening panitia tanggal ..."
                className="field-input mt-1.5 min-h-[76px] py-2.5"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busyId === selected.id}
                  onClick={() => updateDonationStatus(selected.id, "verified", reviewNote)}
                  className="min-h-[44px] rounded-xl bg-[var(--brand-primary)] px-4 text-sm font-semibold text-[var(--brand-on-primary)] hover:bg-[var(--brand-primary-hover)] disabled:opacity-50"
                >
                  Setujui & Verifikasi
                </button>
                <button
                  type="button"
                  disabled={busyId === selected.id}
                  onClick={() => updateDonationStatus(selected.id, "rejected", reviewNote)}
                  className="min-h-[44px] rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-4 text-sm font-semibold text-[var(--status-danger)] disabled:opacity-50"
                >
                  Perlu Konfirmasi Ulang
                </button>
              </div>
              <button
                type="button"
                disabled={busyId === selected.id}
                onClick={() => setConfirmDeleteTarget(selected)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[var(--status-danger)] hover:bg-[var(--status-danger-bg)]"
              >
                <TrashIcon size={15} />
                <span>Hapus Data</span>
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        title="Catat Donasi Tunai / Langsung"
        subtitle="Donasi yang dicatat bendahara langsung berstatus Terverifikasi"
      >
        <form onSubmit={handleManualSubmit} className="space-y-4">
          <div>
            <label htmlFor="manual-name" className="block text-sm font-semibold">
              Nama Donatur atau Sumber <span className="text-[var(--status-danger)]">*</span>
            </label>
            <input
              id="manual-name"
              type="text"
              required
              value={manualName}
              onChange={(e) => setManualName(e.target.value)}
              placeholder="Contoh: Infaq Jumat Kelas XI RPL 1"
              className="field-input mt-1.5"
            />
            <label className="mt-2 inline-flex min-h-[44px] items-center gap-2 text-sm text-[var(--ink-secondary)]">
              <input
                type="checkbox"
                checked={manualAnon}
                onChange={(e) => setManualAnon(e.target.checked)}
                className="h-4 w-4 accent-[var(--brand-primary)]"
              />
              <span>Tampilkan sebagai Hamba Allah di publik</span>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="manual-amount" className="block text-sm font-semibold">
                Nominal (Rp) <span className="text-[var(--status-danger)]">*</span>
              </label>
              <input
                id="manual-amount"
                type="number"
                min={1000}
                required
                value={manualAmount}
                onChange={(e) => setManualAmount(e.target.value)}
                className="field-input tabular-nums mt-1.5"
              />
            </div>
            <div>
              <label htmlFor="manual-category" className="block text-sm font-semibold">
                Kategori
              </label>
              <select
                id="manual-category"
                value={manualCategory}
                onChange={(e) => setManualCategory(e.target.value as DonorCategory)}
                className="field-input mt-1.5"
              >
                {(Object.keys(DONOR_CATEGORY_LABELS) as DonorCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {DONOR_CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="manual-type" className="block text-sm font-semibold">
                Jenis Donasi
              </label>
              <select
                id="manual-type"
                value={manualType}
                onChange={(e) => setManualType(e.target.value as DonationType)}
                className="field-input mt-1.5"
              >
                {(Object.keys(DONATION_TYPE_LABELS) as DonationType[]).map((key) => (
                  <option key={key} value={key}>
                    {DONATION_TYPE_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="manual-batch" className="block text-sm font-semibold">
                Kelas / Angkatan (Opsional)
              </label>
              <input
                id="manual-batch"
                type="text"
                value={manualBatch}
                onChange={(e) => setManualBatch(e.target.value)}
                className="field-input mt-1.5"
              />
            </div>
          </div>

          <div>
            <label htmlFor="manual-method" className="block text-sm font-semibold">
              Metode Penerimaan
            </label>
            <input
              id="manual-method"
              type="text"
              value={manualMethod}
              onChange={(e) => setManualMethod(e.target.value)}
              className="field-input mt-1.5"
            />
          </div>

          <div>
            <label htmlFor="manual-note" className="block text-sm font-semibold">
              Catatan Bendahara
            </label>
            <input
              id="manual-note"
              type="text"
              value={manualNote}
              onChange={(e) => setManualNote(e.target.value)}
              placeholder="Contoh: Diterima tunai di ruang guru"
              className="field-input mt-1.5"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setManualOpen(false)}
              className="min-h-[44px] rounded-xl border border-[var(--border-default)] bg-[var(--bg-ground)] px-4 text-sm font-semibold"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={savingManual}
              className="min-h-[44px] rounded-xl bg-[var(--brand-primary)] px-5 text-sm font-semibold text-[var(--brand-on-primary)] disabled:opacity-50"
            >
              {savingManual ? "Menyimpan..." : "Simpan sebagai Terverifikasi"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDeleteTarget)}
        title="Hapus Catatan Donasi?"
        description={
          confirmDeleteTarget
            ? `Catatan donasi ${confirmDeleteTarget.code} atas nama ${confirmDeleteTarget.donorName} (${formatRupiah(confirmDeleteTarget.amount)}) akan dihapus permanen dari basis data.`
            : ""
        }
        busy={busyId !== null}
        onCancel={() => setConfirmDeleteTarget(null)}
        onConfirm={() => void executeDelete()}
      />
    </div>
  );
}

"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  ArrowRightIcon,
  BankVaultIcon,
  CheckMarkIcon,
  CloseMarkIcon,
  CopyLedgerIcon,
  ExternalLinkIcon,
  PrintReceiptIcon,
  QrCodeIcon,
  UploadSheetIcon,
} from "@/components/icons/ArchitecturalIcons";
import { DonationStatusBadge } from "@/components/shared/StatusBadge";
import {
  DONATION_TYPE_LABELS,
  DONOR_CATEGORY_LABELS,
  formatIndonesianDateTime,
  formatRupiah,
  formatUniqueCode,
  splitRupiahForUniqueCode,
} from "@/lib/format";
import { withBasePath } from "@/lib/paths";
import type {
  CampaignSettings,
  DonationPrefill,
  DonationRecord,
  DonationType,
  DonorCategory,
} from "@/lib/types";
import { buildDonationWhatsAppUrl } from "@/lib/whatsapp";

interface DonationDrawerProps {
  open: boolean;
  onClose: () => void;
  settings: CampaignSettings;
  prefill: DonationPrefill | null;
  onDonationCreated: (donation: DonationRecord) => void;
  onTrackCode: (code: string) => void;
  onNotify?: (text: string, tone?: "success" | "error") => void;
}

const QUICK_AMOUNTS = [25000, 50000, 100000, 250000, 500000, 1000000];

export function DonationDrawer({
  open,
  onClose,
  settings,
  prefill,
  onDonationCreated,
  onTrackCode,
  onNotify,
}: DonationDrawerProps) {
  const headingId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [payTab, setPayTab] = useState<"bank" | "qris">("bank");

  const [donationType, setDonationType] = useState<DonationType>("infaq_umum");
  const [amount, setAmount] = useState<string>("100000");
  const [packageSummary, setPackageSummary] = useState<string>("");
  const [donorName, setDonorName] = useState<string>("");
  const [isAnonymous, setIsAnonymous] = useState<boolean>(false);
  const [category, setCategory] = useState<DonorCategory>("alumni");
  const [classOrBatch, setClassOrBatch] = useState<string>("");
  const [whatsapp, setWhatsapp] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<string>("Transfer Bank");
  const [prayerMessage, setPrayerMessage] = useState<string>("");
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreviewUrl, setProofPreviewUrl] = useState<string>("");

  const [fieldErrors, setFieldErrors] = useState<{ donorName?: string; amount?: string }>({});
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [copiedAccount, setCopiedAccount] = useState<boolean>(false);
  const [copiedAmount, setCopiedAmount] = useState<boolean>(false);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [previewUniqueCode, setPreviewUniqueCode] = useState<number>(1);
  const [submittedDonation, setSubmittedDonation] = useState<DonationRecord | null>(null);

  useEffect(() => {
    if (!prefill) return;
    if (prefill.donationType) setDonationType(prefill.donationType);
    if (prefill.amount && prefill.amount >= 1000) {
      setAmount(String(prefill.amount));
      setFieldErrors((prev) => ({ ...prev, amount: undefined }));
    }
    if (prefill.packageSummary !== undefined) setPackageSummary(prefill.packageSummary);
    if (prefill.classOrBatch !== undefined) setClassOrBatch(prefill.classOrBatch);
    if (prefill.prayerMessage !== undefined) setPrayerMessage(prefill.prayerMessage);
  }, [prefill]);

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setSubmittedDonation(null);
    setErrorMessage("");
    setFieldErrors({});
    let active = true;
    fetch(withBasePath("/api/donations/next-code"), { cache: "no-store" })
      .then((res) => res.json())
      .then((data: { nextUniqueCode?: number }) => {
        if (active && typeof data.nextUniqueCode === "number" && data.nextUniqueCode >= 1) {
          setPreviewUniqueCode(data.nextUniqueCode);
        }
      })
      .catch(() => {
        // Fallback keeps default 1.
      });
    return () => {
      active = false;
    };
  }, [open]);

  useEffect(() => {
    if (!proofFile || !proofFile.type.startsWith("image/")) {
      setProofPreviewUrl("");
      return;
    }
    const url = URL.createObjectURL(proofFile);
    setProofPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [proofFile]);

  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    panelRef.current?.focus();

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus();
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  const hasBankAccount = Boolean(settings.bankName && settings.bankAccountNumber);
  const hasQris = Boolean(settings.qrisImageUrl);
  const numericAmount = Number(amount);
  const isCashPayment = paymentMethod.toLowerCase().includes("tunai");
  const activeUniqueCode = isCashPayment ? 0 : previewUniqueCode;
  const safeBaseAmount = Number.isFinite(numericAmount) && numericAmount > 0 ? Math.floor(numericAmount) : 0;
  const exactTransferTotal = safeBaseAmount > 0 ? safeBaseAmount + activeUniqueCode : 0;
  const transferParts = splitRupiahForUniqueCode(exactTransferTotal);

  function goToStep2() {
    if (!Number.isFinite(numericAmount) || numericAmount < 1000) {
      setFieldErrors({ amount: "Masukkan nominal donasi minimal Rp 1.000." });
      return;
    }
    setFieldErrors({});
    setErrorMessage("");
    setStep(2);
  }

  async function handleCopyAccount() {
    if (!settings.bankAccountNumber) return;
    try {
      await navigator.clipboard.writeText(settings.bankAccountNumber);
      setCopiedAccount(true);
      onNotify?.("Nomor rekening resmi berhasil disalin.");
      setTimeout(() => setCopiedAccount(false), 2500);
    } catch {
      onNotify?.("Salin nomor rekening secara manual.", "error");
    }
  }

  async function handleCopyExactAmount(value: number) {
    if (!value || value < 1000) return;
    try {
      await navigator.clipboard.writeText(String(value));
      setCopiedAmount(true);
      onNotify?.(`Nominal tepat ${formatRupiah(value)} berhasil disalin.`);
      setTimeout(() => setCopiedAmount(false), 2500);
    } catch {
      onNotify?.("Salin nominal transfer secara manual.", "error");
    }
  }

  async function handleCopyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      onNotify?.(`Kode pelacakan ${code} tersalin.`);
      setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      // Ignore clipboard failure.
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    if (!donorName.trim() || donorName.trim().length < 2) {
      setFieldErrors({
        donorName: "Nama donatur minimal 2 karakter (tetap diperlukan panitia walau Hamba Allah).",
      });
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount < 1000) {
      setFieldErrors({ amount: "Minimal donasi Rp 1.000." });
      setStep(1);
      return;
    }

    // Open blank tab synchronously on user click so mobile/desktop popup blockers don't block WhatsApp.
    const waTab = window.open("", "_blank");
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("donorName", donorName.trim());
      formData.append("isAnonymous", String(isAnonymous));
      formData.append("category", category);
      formData.append("classOrBatch", classOrBatch.trim());
      formData.append("whatsapp", whatsapp.trim());
      formData.append("donationType", donationType);
      formData.append("packageSummary", packageSummary.trim());
      formData.append("amount", String(Math.floor(numericAmount)));
      if (!isCashPayment) {
        formData.append("preferredUniqueCode", String(previewUniqueCode));
      }
      formData.append("paymentMethod", paymentMethod);
      formData.append("prayerMessage", prayerMessage.trim());
      if (proofFile) formData.append("proofFile", proofFile);

      const response = await fetch(withBasePath("/api/donations"), {
        method: "POST",
        body: formData,
      });
      const result = (await response.json()) as { donation?: DonationRecord; error?: string };

      if (!response.ok || !result.donation) {
        throw new Error(result.error || "Pengajuan donasi gagal dikirim.");
      }

      const waUrl = buildDonationWhatsAppUrl(result.donation, settings);
      setSubmittedDonation(result.donation);
      onDonationCreated(result.donation);
      onNotify?.(`Konfirmasi ${result.donation.code} dicatat. Membuka WhatsApp panitia...`);
      setStep(3);
      setDonorName("");
      setIsAnonymous(false);
      setClassOrBatch("");
      setWhatsapp("");
      setPackageSummary("");
      setPrayerMessage("");
      setProofFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";

      if (waTab && !waTab.closed) {
        waTab.opener = null;
        waTab.location.href = waUrl;
      } else {
        window.location.assign(waUrl);
      }
    } catch (err) {
      if (waTab && !waTab.closed) waTab.close();
      setErrorMessage(err instanceof Error ? err.message : "Gagal mengirim pengajuan donasi.");
    } finally {
      setSubmitting(false);
    }
  }

  return createPortal(
    <div
      className="animate-modal-backdrop fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="animate-modal-panel flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
        style={{ boxShadow: "var(--shadow-lg)" }}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] px-4 py-3.5 sm:px-6 sm:py-4">
          <div>
            <p className="text-xs font-semibold text-[var(--accent-brass)]">
              {step === 1
                ? "Langkah 1 dari 2 · Nominal & Transfer"
                : step === 2
                  ? "Langkah 2 dari 2 · Konfirmasi Donatur"
                  : "Pengajuan Donasi Tercatat"}
            </p>
            <h2 id={headingId} className="font-display text-xl font-semibold">
              {step === 3 ? "Terima Kasih atas Amanah Anda" : `Donasi ${settings.mosqueName}`}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel donasi"
            className="interactive-pill inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-ground)] text-[var(--ink-primary)] hover:bg-[var(--bg-recessed)]"
          >
            <CloseMarkIcon size={18} />
          </button>
        </div>

        {/* Step Indicator Progress Bar */}
        <div className="h-1 w-full bg-[var(--bg-recessed)]">
          <div
            className="h-full bg-[var(--brand-primary)] transition-all duration-300"
            style={{
              width: step === 1 ? "50%" : "100%",
              transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          />
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {step === 1 && (
            <div key="drawer-step-1" className="animate-tab-panel space-y-6">
              <div>
                <p className="text-xs font-semibold text-[var(--ink-muted)]">Jenis Kontribusi</p>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(Object.keys(DONATION_TYPE_LABELS) as DonationType[]).map((key) => {
                    const active = donationType === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setDonationType(key)}
                        className={`interactive-pill min-h-[44px] rounded-xl border px-2.5 py-2 text-center text-xs font-semibold ${
                          active
                            ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-[var(--brand-on-primary)] shadow-xs"
                            : "border-[var(--border-default)] bg-[var(--bg-ground)] text-[var(--ink-secondary)] hover:bg-[var(--bg-recessed)]"
                        }`}
                      >
                        {key === "infaq_umum"
                          ? "Infaq Umum"
                          : key === "wakaf_material"
                            ? "Wakaf Material"
                            : "Patungan"}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="drawer-amount" className="block text-xs font-semibold text-[var(--ink-muted)]">
                  Pilih atau Ketik Nominal (Rupiah)
                </label>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {QUICK_AMOUNTS.map((preset) => {
                    const active = numericAmount === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setAmount(String(preset));
                          setFieldErrors({});
                        }}
                        className={`interactive-pill tabular-nums min-h-[44px] rounded-xl border px-2 text-xs font-bold sm:text-sm ${
                          active
                            ? "border-[var(--accent-brass)] bg-[var(--accent-brass)] text-[var(--accent-on-brass)] shadow-xs"
                            : "border-[var(--border-default)] bg-[var(--bg-ground)] text-[var(--ink-primary)] hover:bg-[var(--bg-recessed)]"
                        }`}
                      >
                        {formatRupiah(preset)}
                      </button>
                    );
                  })}
                </div>

                <div className="relative mt-3">
                  <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-bold text-[var(--ink-muted)]">
                    Rp
                  </span>
                  <input
                    id="drawer-amount"
                    type="number"
                    min={1000}
                    step={1000}
                    value={amount}
                    aria-invalid={Boolean(fieldErrors.amount)}
                    onChange={(e) => {
                      setAmount(e.target.value);
                      if (fieldErrors.amount) setFieldErrors({});
                    }}
                    className="field-input tabular-nums pl-11 text-base font-bold"
                  />
                </div>
                {fieldErrors.amount && (
                  <p className="mt-1.5 text-xs font-medium text-[var(--status-danger)]">
                    {fieldErrors.amount}
                  </p>
                )}

                {packageSummary && (
                  <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[var(--accent-brass)]/35 bg-[var(--accent-brass-soft)] px-3.5 py-2.5 text-xs">
                    <span className="font-medium text-[var(--ink-primary)]">{packageSummary}</span>
                    <button
                      type="button"
                      onClick={() => setPackageSummary("")}
                      className="shrink-0 font-semibold text-[var(--accent-brass)] underline"
                    >
                      Hapus
                    </button>
                  </div>
                )}

                {safeBaseAmount >= 1000 && !isCashPayment && (
                  <div className="mt-3.5 rounded-2xl border border-[var(--accent-brass)]/35 bg-[var(--accent-brass-soft)] p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-semibold text-[var(--ink-secondary)]">
                            Total Transfer Tepat
                          </p>
                          <span className="font-mono-code rounded-full bg-[var(--accent-brass)] px-2 py-0.5 text-[11px] font-bold text-[var(--accent-on-brass)]">
                            Kode Unik +{activeUniqueCode}
                          </span>
                        </div>
                        <p className="font-mono-code mt-1 text-xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-2xl">
                          <span>{transferParts.prefix}</span>
                          <span className="rounded bg-[var(--accent-brass)]/20 px-1 text-[var(--accent-brass)]">
                            {transferParts.tail}
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyExactAmount(exactTransferTotal)}
                        className="interactive-pill inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--accent-brass)]/35 bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--ink-primary)]"
                      >
                        {copiedAmount ? (
                          <CheckMarkIcon size={14} className="text-[var(--status-success)]" />
                        ) : (
                          <CopyLedgerIcon size={14} />
                        )}
                        <span>{copiedAmount ? "Tersalin" : "Salin Nominal"}</span>
                      </button>
                    </div>
                    <p className="mt-2 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
                      Nominal {formatRupiah(safeBaseAmount)} + kode unik{" "}
                      <strong>Rp {activeUniqueCode}</strong> (#{formatUniqueCode(activeUniqueCode)})
                      memudahkan bendahara memverifikasi mutasi rekening dan ikut didonasikan.
                    </p>
                  </div>
                )}
              </div>

              {/* Official Payment Destination */}
              <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-ground)] p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold tracking-wide text-[var(--ink-muted)] uppercase">
                    Tujuan Transfer Resmi
                  </p>
                  <div className="inline-flex rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setPayTab("bank");
                        setPaymentMethod("Transfer Bank");
                      }}
                      className={`inline-flex min-h-[34px] items-center gap-1 rounded-md px-2.5 font-semibold transition-colors ${
                        payTab === "bank"
                          ? "bg-[var(--brand-primary)] text-[var(--brand-on-primary)]"
                          : "text-[var(--ink-secondary)]"
                      }`}
                    >
                      <BankVaultIcon size={13} />
                      <span>Bank</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPayTab("qris");
                        setPaymentMethod("QRIS Panitia");
                      }}
                      className={`inline-flex min-h-[34px] items-center gap-1 rounded-md px-2.5 font-semibold transition-colors ${
                        payTab === "qris"
                          ? "bg-[var(--brand-primary)] text-[var(--brand-on-primary)]"
                          : "text-[var(--ink-secondary)]"
                      }`}
                    >
                      <QrCodeIcon size={13} />
                      <span>QRIS</span>
                    </button>
                  </div>
                </div>

                {payTab === "bank" ? (
                  hasBankAccount ? (
                    <div className="mt-3 space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
                      <p className="text-xs font-semibold text-[var(--ink-muted)]">
                        {settings.bankName}
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-mono-code text-lg font-bold text-[var(--brand-primary)]">
                          {settings.bankAccountNumber}
                        </p>
                        <button
                          type="button"
                          onClick={handleCopyAccount}
                          className="interactive-pill inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-ground)] px-3 text-xs font-semibold text-[var(--ink-primary)]"
                        >
                          {copiedAccount ? (
                            <CheckMarkIcon size={14} className="text-[var(--status-success)]" />
                          ) : (
                            <CopyLedgerIcon size={14} />
                          )}
                          <span>{copiedAccount ? "Tersalin" : "Salin"}</span>
                        </button>
                      </div>
                      {settings.bankAccountHolder && (
                        <p className="text-xs text-[var(--ink-secondary)]">
                          a.n. <strong>{settings.bankAccountHolder}</strong>
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="mt-3 rounded-xl border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-3.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                      <strong className="text-[var(--status-warning)]">
                        Rekening panitia belum diisi.
                      </strong>{" "}
                      Anda tetap dapat mencatat komitmen donasi atau{" "}
                      <Link href="/admin" className="font-semibold text-[var(--brand-primary)] underline">
                        lengkapi di Panel Panitia
                      </Link>
                      .
                    </div>
                  )
                ) : hasQris ? (
                  <div className="mt-3 flex flex-col items-center rounded-xl border border-[var(--border-subtle)] bg-white p-3">
                    <img
                      src={withBasePath(settings.qrisImageUrl)}
                      alt={`QRIS resmi ${settings.mosqueName}`}
                      width={220}
                      height={220}
                      className="aspect-square w-full max-w-[200px] object-contain"
                    />
                    <p className="mt-2 text-center text-xs text-neutral-600">
                      Pindai QRIS resmi lalu lanjutkan konfirmasi di langkah berikutnya.
                    </p>
                  </div>
                ) : (
                  <p className="mt-3 rounded-xl border border-dashed border-[var(--border-default)] bg-[var(--bg-surface)] p-3.5 text-xs text-[var(--ink-muted)]">
                    Gambar QRIS resmi belum diunggah panitia. Gunakan transfer bank atau catatan langsung.
                  </p>
                )}
              </div>
            </div>
          )}

          {step === 2 && (
            <form
              id="drawer-donation-form"
              key="drawer-step-2"
              onSubmit={handleSubmit}
              noValidate
              className="animate-tab-panel space-y-4"
            >
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-ground)] px-4 py-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs text-[var(--ink-muted)]">
                      {DONATION_TYPE_LABELS[donationType]}
                    </p>
                    {activeUniqueCode > 0 && (
                      <span className="font-mono-code rounded-full bg-[var(--accent-brass-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--accent-brass)]">
                        Kode Unik +{activeUniqueCode}
                      </span>
                    )}
                  </div>
                  <p className="tabular-nums font-display text-xl font-bold text-[var(--brand-primary)]">
                    {formatRupiah(exactTransferTotal)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="min-h-[38px] shrink-0 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-recessed)]"
                >
                  Ubah Nominal
                </button>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-3.5 text-sm font-medium text-[var(--status-danger)]"
                >
                  {errorMessage}
                </div>
              )}

              <div>
                <label htmlFor="drawer-name" className="block text-sm font-semibold">
                  Nama Lengkap Donatur <span className="text-[var(--status-danger)]">*</span>
                </label>
                <input
                  id="drawer-name"
                  type="text"
                  required
                  autoComplete="name"
                  value={donorName}
                  aria-invalid={Boolean(fieldErrors.donorName)}
                  onChange={(e) => {
                    setDonorName(e.target.value);
                    if (fieldErrors.donorName) setFieldErrors({});
                  }}
                  placeholder="Nama Anda atau perwakilan kelas"
                  className="field-input mt-1.5"
                />
                {fieldErrors.donorName && (
                  <p className="mt-1 text-xs font-medium text-[var(--status-danger)]">
                    {fieldErrors.donorName}
                  </p>
                )}
                <label className="mt-2 inline-flex min-h-[40px] items-center gap-2 text-xs text-[var(--ink-secondary)]">
                  <input
                    type="checkbox"
                    checked={isAnonymous}
                    onChange={(e) => setIsAnonymous(e.target.checked)}
                    className="h-4 w-4 accent-[var(--brand-primary)]"
                  />
                  <span>Tampilkan sebagai <strong>Hamba Allah</strong> di laporan publik</span>
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="drawer-category" className="block text-sm font-semibold">
                    Hubungan SMKN 2
                  </label>
                  <select
                    id="drawer-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as DonorCategory)}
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
                  <label htmlFor="drawer-batch" className="block text-sm font-semibold">
                    Kelas / Angkatan
                  </label>
                  <input
                    id="drawer-batch"
                    type="text"
                    value={classOrBatch}
                    onChange={(e) => setClassOrBatch(e.target.value)}
                    placeholder="Opsional (mis. Alumni 2020)"
                    className="field-input mt-1.5"
                  />
                </div>

                <div>
                  <label htmlFor="drawer-wa" className="block text-sm font-semibold">
                    WhatsApp (Opsional)
                  </label>
                  <input
                    id="drawer-wa"
                    type="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className="field-input mt-1.5"
                  />
                </div>

                <div>
                  <label htmlFor="drawer-method" className="block text-sm font-semibold">
                    Saluran
                  </label>
                  <select
                    id="drawer-method"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="field-input mt-1.5"
                  >
                    <option value="Transfer Bank">Transfer Bank</option>
                    <option value="QRIS Panitia">QRIS Panitia</option>
                    <option value="Tunai ke Sekretariat Panitia">Tunai ke Sekretariat</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="drawer-proof" className="block text-sm font-semibold">
                  Bukti Transfer (JPG, PNG, PDF maks. 5 MB)
                </label>
                <div className="mt-1.5 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-ground)] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2 text-xs text-[var(--ink-secondary)]">
                      <UploadSheetIcon size={16} className="shrink-0 text-[var(--brand-primary)]" />
                      <span className="truncate">
                        {proofFile ? proofFile.name : "Pilih struk / tangkapan layar"}
                      </span>
                    </div>
                    <label
                      htmlFor="drawer-proof"
                      className="interactive-pill inline-flex min-h-[38px] shrink-0 items-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
                    >
                      {proofFile ? "Ganti Berkas" : "Pilih Berkas"}
                    </label>
                    <input
                      ref={fileInputRef}
                      id="drawer-proof"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      onChange={(e) => setProofFile(e.target.files?.[0] ?? null)}
                      className="sr-only"
                    />
                  </div>
                  {proofPreviewUrl && (
                    <img
                      src={proofPreviewUrl}
                      alt="Pratinjau bukti transfer"
                      className="mt-2.5 max-h-36 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] object-contain"
                    />
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="drawer-prayer" className="block text-sm font-semibold">
                  Doa / Pesan Pembangunan (Opsional)
                </label>
                <textarea
                  id="drawer-prayer"
                  rows={2}
                  value={prayerMessage}
                  onChange={(e) => setPrayerMessage(e.target.value)}
                  placeholder="Tuliskan doa kebaikan untuk pembangunan masjid"
                  className="field-input mt-1.5 min-h-[72px] py-2.5"
                />
              </div>
            </form>
          )}

          {step === 3 && submittedDonation && (
            <div key="drawer-step-3" className="animate-tab-panel space-y-5">
              <div className="flex flex-col items-center rounded-2xl border border-[var(--status-success-border)] bg-[var(--status-success-bg)] p-6 text-center">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--status-success)] text-white shadow-sm">
                  <CheckMarkIcon size={24} />
                </span>
                <p className="mt-3 text-xs font-semibold text-[var(--status-success)]">
                  Kode Pelacakan Resmi
                </p>
                <p className="font-mono-code mt-1 text-2xl font-bold text-[var(--ink-primary)]">
                  {submittedDonation.code}
                </p>
                <div className="mt-2">
                  <DonationStatusBadge status={submittedDonation.status} />
                </div>
              </div>

              {!submittedDonation.paymentMethod.toLowerCase().includes("tunai") &&
                submittedDonation.uniqueCode > 0 &&
                submittedDonation.uniqueCode !== previewUniqueCode && (
                  <div
                    role="status"
                    className="rounded-xl border border-[var(--accent-brass)]/40 bg-[var(--accent-brass-soft)] p-3.5 text-xs leading-relaxed text-[var(--ink-primary)]"
                  >
                    Kode unik diperbarui otomatis ke{" "}
                    <strong className="font-mono-code text-[var(--accent-brass)]">
                      #{formatUniqueCode(submittedDonation.uniqueCode)}
                    </strong>{" "}
                    agar tidak bentrok dengan donatur lain. Gunakan nominal total{" "}
                    <strong>{formatRupiah(submittedDonation.amount)}</strong> saat transfer.
                  </div>
                )}

              <dl className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-ground)] text-sm">
                <div className="flex justify-between gap-4 px-4 py-2.5">
                  <dt className="text-[var(--ink-muted)]">Donatur</dt>
                  <dd className="font-semibold">
                    {submittedDonation.isAnonymous ? "Hamba Allah" : submittedDonation.donorName}
                  </dd>
                </div>
                {submittedDonation.uniqueCode > 0 && (
                  <div className="flex justify-between gap-4 px-4 py-2.5">
                    <dt className="text-[var(--ink-muted)]">Nominal + Kode Unik</dt>
                    <dd className="tabular-nums text-right text-xs font-semibold text-[var(--ink-secondary)]">
                      {formatRupiah(submittedDonation.baseAmount)} + Rp {submittedDonation.uniqueCode}{" "}
                      <span className="font-mono-code text-[var(--accent-brass)]">
                        (#{formatUniqueCode(submittedDonation.uniqueCode)})
                      </span>
                    </dd>
                  </div>
                )}
                <div className="flex items-center justify-between gap-4 px-4 py-2.5">
                  <dt className="text-[var(--ink-muted)]">Total Transfer Tepat</dt>
                  <dd className="flex items-center gap-2">
                    <span className="font-mono-code font-bold text-[var(--accent-brass)]">
                      {formatRupiah(submittedDonation.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyExactAmount(submittedDonation.amount)}
                      className="rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-primary)]"
                    >
                      {copiedAmount ? "Tersalin" : "Salin"}
                    </button>
                  </dd>
                </div>
                <div className="flex justify-between gap-4 px-4 py-2.5">
                  <dt className="text-[var(--ink-muted)]">Waktu</dt>
                  <dd>{formatIndonesianDateTime(submittedDonation.createdAt)}</dd>
                </div>
              </dl>

              <div className="no-print space-y-2.5">
                <a
                  href={buildDonationWhatsAppUrl(submittedDonation, settings)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="interactive-pill inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 text-sm font-semibold text-[var(--brand-on-primary)] shadow-sm hover:bg-[var(--brand-primary-hover)]"
                >
                  <span>Buka WhatsApp Panitia</span>
                  <ExternalLinkIcon size={15} />
                </a>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleCopyCode(submittedDonation.code)}
                    className="interactive-pill inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-ground)] px-4 text-sm font-semibold text-[var(--ink-primary)]"
                  >
                    {copiedCode ? <CheckMarkIcon size={15} /> : <CopyLedgerIcon size={15} />}
                    <span>{copiedCode ? "Tersalin" : "Salin Kode"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="interactive-pill inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-ground)] px-4 text-sm font-semibold text-[var(--ink-primary)]"
                  >
                    <PrintReceiptIcon size={15} />
                    <span>Cetak Bukti</span>
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onTrackCode(submittedDonation.code);
                  onClose();
                }}
                className="min-h-[44px] w-full rounded-xl text-sm font-semibold text-[var(--brand-primary)] underline underline-offset-4"
              >
                Pantau status di Cek Donasi
              </button>
            </div>
          )}
        </div>

        {/* Sticky Footer CTA */}
        {step !== 3 && (
          <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-4 sm:px-6">
            {step === 1 ? (
              <button
                key="drawer-next-btn"
                type="button"
                onClick={goToStep2}
                className="interactive-pill inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] px-5 text-sm font-semibold text-[var(--brand-on-primary)] shadow-sm hover:bg-[var(--brand-primary-hover)]"
              >
                <span>
                  Lanjut Konfirmasi ({formatRupiah(exactTransferTotal)})
                </span>
                <ArrowRightIcon size={16} />
              </button>
            ) : (
              <button
                key="drawer-submit-btn"
                type="submit"
                form="drawer-donation-form"
                disabled={submitting}
                className="interactive-pill inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] px-5 text-sm font-semibold text-[var(--brand-on-primary)] shadow-sm hover:bg-[var(--brand-primary-hover)] disabled:opacity-50"
              >
                <span>{submitting ? "Menyimpan & Membuka WhatsApp..." : "Kirim & Buka WhatsApp"}</span>
                {!submitting && <ArrowRightIcon size={16} />}
              </button>
            )}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

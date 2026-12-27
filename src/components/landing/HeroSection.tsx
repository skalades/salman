"use client";

import React, { useRef, useState } from "react";
import {
  ArrowRightIcon,
  ShieldCheckIcon,
} from "@/components/icons/ArchitecturalIcons";
import { AnimatedNumber, TiltShowcase } from "@/components/shared/InteractiveMotion";
import { formatRupiah } from "@/lib/format";
import { withBasePath } from "@/lib/paths";
import type { CampaignSettings, CampaignTotals } from "@/lib/types";
import type { HubTabId } from "./InteractiveHubSection";

interface HeroSectionProps {
  settings: CampaignSettings;
  totals: CampaignTotals;
  onQuickDonate: (amount: number) => void;
  onJumpToHub: (tab: HubTabId) => void;
}

const HERO_AMOUNTS = [50000, 100000, 250000, 500000];

export function HeroSection({
  settings,
  totals,
  onQuickDonate,
  onJumpToHub,
}: HeroSectionProps) {
  const [rawAmount, setRawAmount] = useState<string>("100000");
  const [amountError, setAmountError] = useState<string>("");
  const inputRef = useRef<HTMLInputElement>(null);

  const numericAmount = Number(rawAmount) || 0;
  const formattedAmount =
    numericAmount > 0 ? new Intl.NumberFormat("id-ID").format(numericAmount) : "";

  function handleQuickDonateSubmit() {
    if (numericAmount < 1000) {
      setAmountError("Masukkan nominal minimal Rp 1.000.");
      inputRef.current?.focus();
      return;
    }
    setAmountError("");
    onQuickDonate(numericAmount);
  }

  const hasTarget = settings.targetAmount !== null && settings.targetAmount > 0;
  const percentReached = hasTarget
    ? Math.min(100, Math.round((totals.verifiedTotal / (settings.targetAmount as number)) * 100))
    : null;

  const heroSrc = withBasePath(settings.heroImageUrl || "/images/as-salman-hero.jpg");
  const heroAlt = settings.heroImageUrl
    ? `Dokumentasi pembangunan ${settings.mosqueName} ${settings.schoolName}`
    : `Visualisasi konsep arsitektur ${settings.mosqueName} ${settings.schoolName}`;

  return (
    <section
      id="beranda"
      className="relative flex items-center pt-3 pb-10 sm:pt-8 sm:pb-14 lg:min-h-[calc(100dvh-76px)] lg:py-12"
    >
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-5 sm:gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Editorial + Quick Donate (second on mobile, left on desktop) */}
          <div className="order-2 lg:order-1 lg:col-span-6">
            <h1 className="animate-hero-2 type-hero font-display font-semibold text-[var(--ink-primary)]">
              {settings.tagline ||
                `Membangun ${settings.mosqueName} bersama keluarga besar ${settings.schoolName}.`}
            </h1>

            <p className="animate-hero-3 mt-2.5 max-w-[48ch] text-sm leading-relaxed text-[var(--ink-muted)] sm:mt-4 sm:text-base lg:text-lg">
              {settings.description}
            </p>

            {/* Compact Interactive Quick-Donate Picker */}
            <div className="animate-hero-4 mt-4 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3.5 shadow-xs sm:mt-7 sm:p-5 sm:shadow-sm">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--ink-muted)]">
                <span>Pilih nominal cepat</span>
                <span className="inline-flex items-center gap-1 text-[var(--brand-primary)]">
                  <ShieldCheckIcon size={14} />
                  <span>Verifikasi Bendahara</span>
                </span>
              </div>

              <div className="mt-2.5 grid grid-cols-2 gap-2 sm:mt-3 sm:grid-cols-4">
                {HERO_AMOUNTS.map((preset) => {
                  const active = numericAmount === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setRawAmount(String(preset));
                        setAmountError("");
                      }}
                      className={`interactive-pill tabular-nums min-h-[44px] rounded-xl border px-2 text-xs font-bold sm:text-sm ${
                        active
                          ? "border-[var(--brand-primary)] bg-[var(--brand-soft)] text-[var(--brand-primary)] shadow-xs"
                          : "border-[var(--border-subtle)] bg-[var(--bg-ground)] text-[var(--ink-secondary)] hover:border-[var(--border-default)] hover:text-[var(--ink-primary)]"
                      }`}
                    >
                      {formatRupiah(preset)}
                    </button>
                  );
                })}
              </div>

              <div className="mt-2.5">
                <label htmlFor="hero-manual-amount" className="sr-only">
                  Atau masukkan nominal manual (Rupiah)
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-bold text-[var(--ink-muted)]">
                    Rp
                  </span>
                  <input
                    ref={inputRef}
                    id="hero-manual-amount"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    value={formattedAmount}
                    aria-invalid={Boolean(amountError)}
                    aria-describedby={amountError ? "hero-manual-amount-error" : undefined}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, "").slice(0, 10);
                      setRawAmount(digits);
                      if (amountError && Number(digits) >= 1000) {
                        setAmountError("");
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleQuickDonateSubmit();
                      }
                    }}
                    placeholder="Atau ketik nominal lain (min. Rp 1.000)"
                    className="field-input tabular-nums min-h-[44px] pl-10 text-sm font-semibold"
                  />
                </div>
                {amountError && (
                  <p
                    id="hero-manual-amount-error"
                    role="alert"
                    className="mt-1.5 text-xs font-medium text-[var(--status-danger)]"
                  >
                    {amountError}
                  </p>
                )}
              </div>

              <div className="mt-3 flex flex-col gap-2 sm:mt-3.5 sm:flex-row sm:gap-2.5">
                <button
                  type="button"
                  onClick={handleQuickDonateSubmit}
                  className="interactive-pill inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] px-5 text-sm font-semibold text-[var(--brand-on-primary)] shadow-sm hover:bg-[var(--brand-primary-hover)]"
                >
                  <span>
                    {numericAmount >= 1000
                      ? `Salurkan ${formatRupiah(numericAmount)}`
                      : "Salurkan Donasi"}
                  </span>
                  <ArrowRightIcon size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => onJumpToHub("wakaf")}
                  className="interactive-pill inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-transparent px-4 text-sm font-semibold text-[var(--ink-secondary)] hover:border-[var(--border-default)] hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-primary)] sm:min-h-[48px] sm:border-[var(--border-default)] sm:bg-[var(--bg-ground)] sm:text-[var(--ink-primary)]"
                >
                  Wakaf / Patungan
                </button>
              </div>
            </div>
          </div>

          {/* Interactive 3D Showcase + Anchored Live Kas Card (first on mobile, right on desktop) */}
          <div className="animate-hero-1 order-1 lg:order-2 lg:col-span-6">
            <TiltShowcase className="rounded-2xl sm:rounded-3xl">
              <div
                className="overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] sm:rounded-3xl"
                style={{ boxShadow: "var(--shadow-lg)" }}
              >
                <div className="relative overflow-hidden bg-[var(--bg-recessed)]">
                  <img
                    src={heroSrc}
                    alt={heroAlt}
                    width={800}
                    height={600}
                    fetchPriority="high"
                    className="aspect-[16/9] w-full object-cover sm:aspect-[16/10] lg:aspect-[4/3]"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/60 via-black/20 to-transparent sm:h-24" />
                  <p className="absolute right-3.5 bottom-2.5 left-3.5 text-[11px] font-medium text-white/95 sm:right-4 sm:bottom-3 sm:left-4 sm:text-xs">
                    {settings.heroImageUrl
                      ? `Dokumentasi resmi ${settings.mosqueName}`
                      : `Ilustrasi konsep arsitektur ${settings.mosqueName} · ${settings.schoolName}`}
                  </p>
                </div>

                {/* Live Financial Pulse Strip */}
                <div className="p-3.5 sm:p-5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--ink-muted)]">
                        Dana Terverifikasi
                      </p>
                      <p className="mt-0.5 font-display text-2xl font-bold text-[var(--brand-primary)] sm:text-3xl">
                        <AnimatedNumber value={totals.verifiedTotal} formatter={formatRupiah} />
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onJumpToHub("transparansi")}
                      className="min-h-[40px] shrink-0 rounded-xl border border-[var(--border-default)] bg-[var(--bg-ground)] px-3 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
                    >
                      Buku Kas →
                    </button>
                  </div>

                  {hasTarget && percentReached !== null ? (
                    <div className="mt-3 border-t border-[var(--border-subtle)] pt-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
                        <span>
                          Target {formatRupiah(settings.targetAmount as number)} · Saldo{" "}
                          <strong className="tabular-nums text-[var(--accent-brass)]">
                            {formatRupiah(totals.availableBalance)}
                          </strong>
                        </span>
                        <span className="tabular-nums font-bold text-[var(--brand-primary)]">
                          {percentReached}%
                        </span>
                      </div>
                      <div
                        className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-recessed)]"
                        role="progressbar"
                        aria-valuenow={percentReached}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label="Persentase capaian target RAB"
                      >
                        <div
                          className="h-full rounded-full bg-[var(--brand-primary)] transition-all duration-700"
                          style={{
                            width: `${Math.max(percentReached, totals.verifiedTotal > 0 ? 3 : 0)}%`,
                          }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-xs text-[var(--ink-muted)]">
                      <span className="truncate">
                        {totals.verifiedCount} donatur · Saldo{" "}
                        <strong className="tabular-nums text-[var(--accent-brass)]">
                          {formatRupiah(totals.availableBalance)}
                        </strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => onJumpToHub("lacak")}
                        className="inline-flex min-h-[32px] shrink-0 items-center font-semibold text-[var(--brand-primary)] hover:underline"
                      >
                        Cek Kode
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </TiltShowcase>
          </div>
        </div>
      </div>
    </section>
  );
}

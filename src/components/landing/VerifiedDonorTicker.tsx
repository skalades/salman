"use client";

import React from "react";
import { OctagramMark, ShieldCheckIcon } from "@/components/icons/ArchitecturalIcons";
import { formatRupiah } from "@/lib/format";
import type { PublicDonationRecord } from "@/lib/types";

interface VerifiedDonorTickerProps {
  donations: PublicDonationRecord[];
  onSelectTransparency: () => void;
}

/** Accessible scrolling marquee displaying verified donors above the hero. */
export function VerifiedDonorTicker({
  donations,
  onSelectTransparency,
}: VerifiedDonorTickerProps) {
  if (donations.length === 0) return null;

  const durationSeconds = Math.max(24, Math.round(donations.length * 3.8));

  function renderGroup(isDuplicate: boolean) {
    return (
      <div className="flex shrink-0 items-center" aria-hidden={isDuplicate || undefined}>
        {donations.map((donor) => (
          <button
            key={`${isDuplicate ? "dup" : "main"}-${donor.id}`}
            type="button"
            tabIndex={isDuplicate ? -1 : undefined}
            onClick={onSelectTransparency}
            className="inline-flex min-h-[36px] shrink-0 items-center gap-2 pr-5 text-xs whitespace-nowrap hover:underline sm:text-[13px]"
          >
            <OctagramMark size={10} className="shrink-0 text-[#f2c86b]/75" />
            <span className="font-medium text-[var(--ink-on-sanctuary)]">
              {donor.displayName}
              {donor.classOrBatch ? ` (${donor.classOrBatch})` : ""}
            </span>
            <span className="tabular-nums font-bold text-[#f2c86b]">
              {formatRupiah(donor.amount)}
            </span>
          </button>
        ))}
      </div>
    );
  }

  return (
    <div
      className="donor-ticker-shell relative overflow-hidden border-b border-white/10 shadow-xs"
      style={{
        backgroundColor: "var(--bg-sanctuary)",
        color: "var(--ink-on-sanctuary)",
      }}
      role="region"
      aria-label="Daftar berjalan donatur terverifikasi"
    >
      <div className="mx-auto flex max-w-6xl items-center">
        <div className="flex shrink-0 items-center gap-1.5 border-r border-white/10 px-3 py-2 text-[11px] font-semibold tracking-wide text-[#f2c86b] uppercase sm:px-4">
          <ShieldCheckIcon size={13} />
          <span className="sm:hidden">Donatur</span>
          <span className="hidden sm:inline">Donatur Terverifikasi</span>
        </div>

        <div className="relative min-w-0 flex-1 overflow-hidden py-1">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-10 w-6"
            style={{
              background: "linear-gradient(90deg, var(--bg-sanctuary), transparent)",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-10 w-6"
            style={{
              background: "linear-gradient(270deg, var(--bg-sanctuary), transparent)",
            }}
          />

          <div
            className="donor-ticker-track items-center"
            style={{ animationDuration: `${durationSeconds}s` }}
          >
            {renderGroup(false)}
            {renderGroup(true)}
          </div>
        </div>
      </div>
    </div>
  );
}

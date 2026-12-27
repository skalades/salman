import React from "react";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/icons/ArchitecturalIcons";
import { BrandLogo } from "@/components/shared/BrandLogo";
import type { CampaignSettings } from "@/lib/types";

interface FooterProps {
  settings: CampaignSettings;
  onOpenDonate?: () => void;
}

export function Footer({ settings, onOpenDonate }: FooterProps) {
  return (
    <footer className="bg-[var(--bg-ground)] pt-10 pb-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Quiet Sanctuary Closing CTA */}
        <div
          className="flex flex-col items-start justify-between gap-5 rounded-2xl p-5 sm:flex-row sm:items-center sm:rounded-3xl sm:p-8"
          style={{
            backgroundColor: "var(--bg-sanctuary)",
            color: "var(--ink-on-sanctuary)",
            boxShadow: "var(--shadow-md)",
          }}
        >
          <div className="max-w-xl">
            <h2 className="font-display text-2xl font-semibold sm:text-3xl">
              Amal jariyah untuk generasi {settings.schoolName}.
            </h2>
            <p className="mt-1.5 text-sm opacity-80">
              Setiap rupiah dicatat terbuka dan diverifikasi langsung oleh bendahara panitia pembangunan.
            </p>
          </div>

          {onOpenDonate && (
            <button
              type="button"
              onClick={onOpenDonate}
              className="interactive-pill inline-flex min-h-[48px] w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#f2c86b] px-6 text-sm font-bold text-[#0b1f17] shadow-sm hover:bg-[#f7d78a] sm:w-auto"
            >
              <span>Salurkan Donasi</span>
              <ArrowRightIcon size={16} />
            </button>
          )}
        </div>

        {/* Minimal Institutional Row */}
        <div className="mt-8 flex flex-col items-start justify-between gap-4 border-t border-[var(--border-subtle)] pt-6 text-xs text-[var(--ink-muted)] sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <BrandLogo
              logoUrl={settings.logoImageUrl}
              alt={`Logo ${settings.mosqueName} ${settings.schoolName}`}
              size="sm"
            />
            <div>
              <span className="font-semibold text-[var(--ink-primary)]">
                Panitia {settings.mosqueName}
              </span>{" "}
              · {settings.schoolName}
              {settings.committeePhone ? ` · ${settings.committeePhone}` : ""}
            </div>
          </div>

          <div className="flex items-center gap-4">
            {settings.committeeAddress && (
              <span className="hidden md:inline">{settings.committeeAddress}</span>
            )}
            <Link
              href="/admin"
              className="inline-flex min-h-[38px] items-center font-semibold text-[var(--brand-primary)] underline underline-offset-4 hover:text-[var(--brand-primary-hover)]"
            >
              Panel Panitia
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

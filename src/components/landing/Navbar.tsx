"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  CloseMarkIcon,
  MenuLinesIcon,
} from "@/components/icons/ArchitecturalIcons";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import type { CampaignSettings } from "@/lib/types";
import type { HubTabId } from "./InteractiveHubSection";

interface NavbarProps {
  settings: CampaignSettings;
  activeHubTab: HubTabId;
  onJumpToHub: (tab: HubTabId) => void;
  onOpenDonate: () => void;
}

const NAV_LINKS: Array<{ tab: HubTabId; label: string }> = [
  { tab: "progres", label: "Progres" },
  { tab: "wakaf", label: "Kalkulator" },
  { tab: "transparansi", label: "Transparansi" },
  { tab: "lacak", label: "Cek Status" },
];

export function Navbar({
  settings,
  activeHubTab,
  onJumpToHub,
  onOpenDonate,
}: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 14);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMenuOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  return (
    <header
      className={`backdrop-blur-md transition-all duration-200 ${
        scrolled
          ? "border-b border-[var(--border-subtle)]"
          : "border-b border-transparent"
      }`}
      style={{ backgroundColor: "var(--bg-header)" }}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2.5 sm:gap-3 sm:px-6 sm:py-3 lg:px-8">
        <a
          href="#beranda"
          className="group inline-flex min-h-[44px] min-w-0 items-center gap-2.5 rounded-xl text-[var(--ink-primary)] no-underline"
        >
          <BrandLogo
            logoUrl={settings.logoImageUrl}
            alt={`Logo ${settings.mosqueName} ${settings.schoolName}`}
            size="md"
            className="h-9 w-9 transition-transform duration-200 group-hover:scale-105 sm:h-10 sm:w-10"
          />
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="truncate font-display text-[15px] font-semibold tracking-tight sm:text-lg">
              {settings.mosqueName}
            </span>
            <span className="truncate text-[11px] font-medium text-[var(--ink-muted)]">
              {settings.schoolName}
            </span>
          </span>
        </a>

        <nav aria-label="Navigasi utama" className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((item) => {
            const isCurrent = activeHubTab === item.tab;
            return (
              <button
                key={item.tab}
                type="button"
                onClick={() => onJumpToHub(item.tab)}
                className={`min-h-[40px] rounded-xl px-3.5 text-sm font-medium transition-colors duration-150 ${
                  isCurrent
                    ? "text-[var(--brand-primary)] font-semibold"
                    : "text-[var(--ink-secondary)] hover:bg-[var(--bg-recessed)]/70 hover:text-[var(--ink-primary)]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
          <button
            type="button"
            onClick={onOpenDonate}
            className="interactive-pill hidden min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 text-sm font-semibold text-[var(--brand-on-primary)] shadow-xs hover:bg-[var(--brand-primary-hover)] md:inline-flex"
          >
            <span>Donasi</span>
            <ArrowRightIcon size={15} />
          </button>
          <button
            ref={triggerRef}
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={menuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--ink-primary)] md:hidden"
          >
            {menuOpen ? <CloseMarkIcon size={16} /> : <MenuLinesIcon size={16} />}
            <span>{menuOpen ? "Tutup" : "Menu"}</span>
          </button>
        </div>
      </div>

      {menuOpen && (
        <div
          id="mobile-nav-drawer"
          className="animate-modal-panel border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-4 md:hidden"
          style={{ boxShadow: "var(--shadow-lg)" }}
        >
          <nav aria-label="Menu seluler" className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenDonate();
              }}
              className="mb-2 flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 text-sm font-semibold text-[var(--brand-on-primary)] shadow-xs"
            >
              <span>Salurkan Donasi</span>
              <ArrowRightIcon size={15} />
            </button>
            {NAV_LINKS.map((item) => (
              <button
                key={item.tab}
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onJumpToHub(item.tab);
                }}
                className="flex min-h-[44px] items-center justify-between rounded-xl px-3.5 text-left text-base font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-recessed)]"
              >
                <span>{item.label}</span>
                <ArrowRightIcon size={15} className="text-[var(--ink-muted)]" />
              </button>
            ))}
            <div className="mt-2 border-t border-[var(--border-subtle)] pt-3">
              <Link
                href="/admin"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-[44px] items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-ground)] text-sm font-semibold text-[var(--ink-primary)]"
              >
                Masuk Panel Panitia
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

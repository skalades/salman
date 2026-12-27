"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CollapseRailIcon,
  DisbursementIcon,
  DonationsLedgerIcon,
  ExternalLinkIcon,
  EyeIcon,
  EyeOffIcon,
  MilestoneTowerIcon,
  SettingsGearIcon,
  WakafBoxIcon,
} from "@/components/icons/ArchitecturalIcons";
import { BrandLogo, DEFAULT_LOGO_URL } from "@/components/shared/BrandLogo";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { ToastBanner, type ToastMessage } from "@/components/shared/Toast";
import { formatRupiah } from "@/lib/format";
import { withBasePath } from "@/lib/paths";
import { DisbursementsManager } from "./DisbursementsManager";
import { DonationsManager } from "./DonationsManager";
import { MilestonesManager } from "./MilestonesManager";
import { PackagesManager } from "./PackagesManager";
import { SettingsManager } from "./SettingsManager";
import type {
  CampaignSettings,
  CampaignTotals,
  ConstructionMilestone,
  DisbursementRecord,
  DonationRecord,
  WakafPackage,
} from "@/lib/types";

type AdminTab = "donations" | "disbursements" | "milestones" | "packages" | "settings";

interface AdminSessionState {
  authenticated: boolean;
  user?: {
    username: string;
    mustChangePassword: boolean;
  };
}

interface AdminBundle {
  donations: DonationRecord[];
  totals: CampaignTotals;
  disbursements: DisbursementRecord[];
  milestones: ConstructionMilestone[];
  packages: WakafPackage[];
  settings: CampaignSettings;
}

const NAV_ITEMS: Array<{
  id: AdminTab;
  label: string;
  shortLabel: string;
  group: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}> = [
  {
    id: "donations",
    label: "Verifikasi Donasi",
    shortLabel: "Donasi",
    group: "Operasional Kas",
    icon: DonationsLedgerIcon,
  },
  {
    id: "disbursements",
    label: "Pengeluaran Dana",
    shortLabel: "Belanja",
    group: "Operasional Kas",
    icon: DisbursementIcon,
  },
  {
    id: "milestones",
    label: "Tahap Pembangunan",
    shortLabel: "Tahap",
    group: "Konten Pembangunan",
    icon: MilestoneTowerIcon,
  },
  {
    id: "packages",
    label: "Paket Wakaf (RAB)",
    shortLabel: "Wakaf",
    group: "Konten Pembangunan",
    icon: WakafBoxIcon,
  },
  {
    id: "settings",
    label: "Pengaturan Kampanye",
    shortLabel: "Atur",
    group: "Identitas & Akun",
    icon: SettingsGearIcon,
  },
];

const NAV_GROUPS = [
  "Operasional Kas",
  "Konten Pembangunan",
  "Identitas & Akun",
] as const;

export function AdminApp() {
  const [session, setSession] = useState<AdminSessionState | null>(null);
  const [bundle, setBundle] = useState<AdminBundle | null>(null);
  const [loadingBundle, setLoadingBundle] = useState(false);
  const [bundleError, setBundleError] = useState("");
  const [activeTab, setActiveTab] = useState<AdminTab>("donations");
  const [railCollapsed, setRailCollapsed] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [forceCurrentPw, setForceCurrentPw] = useState("");
  const [forceNewPw, setForceNewPw] = useState("");
  const [forceConfirmPw, setForceConfirmPw] = useState("");
  const [showForceCurrentPw, setShowForceCurrentPw] = useState(false);
  const [showForceNewPw, setShowForceNewPw] = useState(false);
  const [forcePwError, setForcePwError] = useState("");
  const [savingForcePw, setSavingForcePw] = useState(false);

  const notify = useCallback((text: string, tone: "success" | "error" = "success") => {
    setToast({ id: Date.now(), text, tone });
  }, []);

  const loadAllAdminData = useCallback(async () => {
    setLoadingBundle(true);
    setBundleError("");
    try {
      const [donRes, disbRes, msRes, pkgRes, setRes] = await Promise.all([
        fetch(withBasePath("/api/admin/donations"), { cache: "no-store" }),
        fetch(withBasePath("/api/admin/disbursements"), { cache: "no-store" }),
        fetch(withBasePath("/api/admin/milestones"), { cache: "no-store" }),
        fetch(withBasePath("/api/admin/packages"), { cache: "no-store" }),
        fetch(withBasePath("/api/admin/settings"), { cache: "no-store" }),
      ]);

      if ([donRes, disbRes, msRes, pkgRes, setRes].some((r) => r.status === 401)) {
        setSession({ authenticated: false });
        setBundle(null);
        return;
      }
      if (!donRes.ok || !disbRes.ok || !msRes.ok || !pkgRes.ok || !setRes.ok) {
        throw new Error("Sebagian data panel panitia gagal dimuat.");
      }

      const [donData, disbData, msData, pkgData, setData] = await Promise.all([
        donRes.json(),
        disbRes.json(),
        msRes.json(),
        pkgRes.json(),
        setRes.json(),
      ]);

      setBundle({
        donations: donData.donations,
        totals: donData.totals,
        disbursements: disbData.disbursements,
        milestones: msData.milestones,
        packages: pkgData.packages,
        settings: setData.settings,
      });
    } catch (error) {
      setBundleError(error instanceof Error ? error.message : "Gagal memuat data panitia.");
    } finally {
      setLoadingBundle(false);
    }
  }, []);

  const checkSession = useCallback(async () => {
    try {
      const response = await fetch(withBasePath("/api/admin/session"), { cache: "no-store" });
      const data = (await response.json()) as AdminSessionState;
      setSession(data);
      if (data.authenticated && !data.user?.mustChangePassword) {
        await loadAllAdminData();
      }
    } catch {
      setSession({ authenticated: false });
    }
  }, [loadAllAdminData]);

  useEffect(() => {
    void checkSession();
  }, [checkSession]);

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoggingIn(true);
    setLoginError("");
    try {
      const response = await fetch(withBasePath("/api/admin/login"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = (await response.json()) as AdminSessionState & { error?: string };
      if (!response.ok || !data.authenticated) {
        throw new Error(data.error || "Gagal masuk ke panel panitia.");
      }
      setSession(data);
      setPassword("");
      if (!data.user?.mustChangePassword) {
        await loadAllAdminData();
      }
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : "Gagal masuk.");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleForcedPasswordChange(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setForcePwError("");
    if (forceNewPw.length < 8) {
      setForcePwError("Kata sandi baru minimal 8 karakter.");
      return;
    }
    if (forceNewPw !== forceConfirmPw) {
      setForcePwError("Konfirmasi kata sandi baru tidak cocok.");
      return;
    }

    setSavingForcePw(true);
    try {
      const response = await fetch(withBasePath("/api/admin/session"), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: forceCurrentPw,
          newPassword: forceNewPw,
        }),
      });
      const data = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) {
        throw new Error(data.error || "Gagal memperbarui kata sandi.");
      }
      setForceCurrentPw("");
      setForceNewPw("");
      setForceConfirmPw("");
      notify(data.message || "Kata sandi berhasil diperbarui. Selamat datang di panel panitia.");
      await checkSession();
    } catch (error) {
      setForcePwError(error instanceof Error ? error.message : "Gagal memperbarui kata sandi.");
    } finally {
      setSavingForcePw(false);
    }
  }

  async function handleLogout() {
    await fetch(withBasePath("/api/admin/logout"), { method: "POST" });
    setSession({ authenticated: false });
    setBundle(null);
  }

  if (session === null) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--bg-ground)] px-4">
        <div
          role="status"
          className="flex items-center gap-3 text-sm font-semibold text-[var(--ink-muted)]"
        >
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--brand-primary)] border-t-transparent" />
          <span>Memeriksa sesi panitia...</span>
        </div>
      </div>
    );
  }

  if (!session.authenticated) {
    return (
      <div className="flex min-h-dvh flex-col bg-[var(--bg-ground)]">
        <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 px-4 py-2.5 backdrop-blur-md">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center gap-2.5 text-sm font-semibold text-[var(--ink-primary)]"
            >
              <BrandLogo
                logoUrl={DEFAULT_LOGO_URL}
                alt="Logo Masjid As-Salman SMKN 2 Garut"
                size="md"
              />
              <span className="truncate">Portal Donasi</span>
            </Link>
            <ThemeToggle />
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-8 sm:py-12">
          <div className="surface-card-elevated overflow-hidden">
            <div
              className="px-5 py-5 sm:px-7 sm:py-6"
              style={{
                backgroundColor: "var(--bg-sanctuary)",
                color: "var(--ink-on-sanctuary)",
              }}
            >
              <p className="text-xs font-semibold tracking-wide text-[#f2c86b] uppercase">
                Masjid As-Salman · SMKN 2 Garut
              </p>
              <h1 className="mt-1 font-display text-2xl font-semibold">Masuk Panel Panitia</h1>
              <p className="mt-1 text-sm opacity-85">
                Verifikasi donasi, catat belanja, dan kelola progres pembangunan.
              </p>
            </div>

            <div className="p-5 sm:p-7">
              {loginError && (
                <div
                  role="alert"
                  className="mb-4 rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-3.5 text-sm font-medium text-[var(--status-danger)]"
                >
                  {loginError}
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label htmlFor="admin-username" className="block text-sm font-semibold">
                    Nama Pengguna
                  </label>
                  <input
                    id="admin-username"
                    type="text"
                    required
                    autoComplete="username"
                    placeholder="Nama pengguna panitia"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="field-input mt-1.5"
                  />
                </div>
                <div>
                  <label htmlFor="admin-password" className="block text-sm font-semibold">
                    Kata Sandi
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="admin-password"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="field-input pr-12"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                      className="absolute inset-y-0 right-1 flex min-w-[44px] items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                    >
                      {showPassword ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loggingIn}
                  className="interactive-pill min-h-[48px] w-full rounded-xl bg-[var(--brand-primary)] px-4 text-sm font-semibold text-[var(--brand-on-primary)] shadow-xs hover:bg-[var(--brand-primary-hover)] disabled:opacity-50"
                >
                  {loggingIn ? "Memeriksa Akun..." : "Masuk ke Panel Panitia"}
                </button>
              </form>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (session.user?.mustChangePassword) {
    return (
      <div className="flex min-h-dvh flex-col bg-[var(--bg-ground)]">
        <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 px-4 py-2.5 backdrop-blur-md">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center gap-2.5 text-sm font-semibold text-[var(--ink-primary)]"
            >
              <BrandLogo
                logoUrl={DEFAULT_LOGO_URL}
                alt="Logo Masjid As-Salman SMKN 2 Garut"
                size="md"
              />
              <span className="truncate">Portal Donasi</span>
            </Link>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <button
                type="button"
                onClick={handleLogout}
                className="min-h-[44px] rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--status-danger-border)] hover:bg-[var(--status-danger-bg)] hover:text-[var(--status-danger)]"
              >
                Keluar
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-8 sm:py-12">
          <div className="surface-card-elevated overflow-hidden">
            <div
              className="px-5 py-5 sm:px-7 sm:py-6"
              style={{
                backgroundColor: "var(--bg-sanctuary)",
                color: "var(--ink-on-sanctuary)",
              }}
            >
              <p className="text-xs font-semibold tracking-wide text-[#f2c86b] uppercase">
                Keamanan Akun Panitia
              </p>
              <h1 className="mt-1 font-display text-2xl font-semibold">
                Ganti Kata Sandi Awal
              </h1>
              <p className="mt-1 text-sm opacity-85">
                Demi keamanan kas dan rekening donasi, perbarui kata sandi awal sebelum mengakses panel.
              </p>
            </div>

            <div className="p-5 sm:p-7">
              {forcePwError && (
                <div
                  role="alert"
                  className="mb-4 rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-3.5 text-sm font-medium text-[var(--status-danger)]"
                >
                  {forcePwError}
                </div>
              )}

              <form onSubmit={handleForcedPasswordChange} className="space-y-4">
                <div>
                  <label htmlFor="force-current-pw" className="block text-sm font-semibold">
                    Kata Sandi Saat Ini
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="force-current-pw"
                      type={showForceCurrentPw ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      value={forceCurrentPw}
                      onChange={(e) => setForceCurrentPw(e.target.value)}
                      className="field-input pr-12"
                    />
                    <button
                      type="button"
                      onClick={() => setShowForceCurrentPw((p) => !p)}
                      aria-label={
                        showForceCurrentPw
                          ? "Sembunyikan kata sandi saat ini"
                          : "Tampilkan kata sandi saat ini"
                      }
                      className="absolute inset-y-0 right-1 flex min-w-[44px] items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                    >
                      {showForceCurrentPw ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="force-new-pw" className="block text-sm font-semibold">
                    Kata Sandi Baru (min. 8 karakter)
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="force-new-pw"
                      type={showForceNewPw ? "text" : "password"}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={forceNewPw}
                      onChange={(e) => setForceNewPw(e.target.value)}
                      className="field-input pr-12"
                    />
                    <button
                      type="button"
                      onClick={() => setShowForceNewPw((p) => !p)}
                      aria-label={
                        showForceNewPw
                          ? "Sembunyikan kata sandi baru"
                          : "Tampilkan kata sandi baru"
                      }
                      className="absolute inset-y-0 right-1 flex min-w-[44px] items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                    >
                      {showForceNewPw ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="force-confirm-pw" className="block text-sm font-semibold">
                    Konfirmasi Kata Sandi Baru
                  </label>
                  <input
                    id="force-confirm-pw"
                    type={showForceNewPw ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={forceConfirmPw}
                    onChange={(e) => setForceConfirmPw(e.target.value)}
                    className="field-input mt-1.5"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingForcePw}
                  className="interactive-pill min-h-[48px] w-full rounded-xl bg-[var(--brand-primary)] px-4 text-sm font-semibold text-[var(--brand-on-primary)] shadow-xs hover:bg-[var(--brand-primary-hover)] disabled:opacity-50"
                >
                  {savingForcePw ? "Menyimpan Kata Sandi..." : "Simpan & Buka Panel Panitia"}
                </button>
              </form>
            </div>
          </div>
        </main>
        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      </div>
    );
  }

  const pendingCount = bundle?.totals.pendingCount ?? 0;
  const currentMeta = NAV_ITEMS.find((i) => i.id === activeTab) ?? NAV_ITEMS[0];

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg-ground)]">
      <a href="#admin-main" className="skip-link">
        Langsung ke area kerja panitia
      </a>

      {/* Compact Mobile-First Sticky App Bar */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 px-3.5 py-2 backdrop-blur-md sm:px-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setRailCollapsed((c) => !c)}
              aria-expanded={!railCollapsed}
              aria-label={railCollapsed ? "Perluas bilah navigasi" : "Ringkas bilah navigasi"}
              className="hidden min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-ground)] transition-colors hover:bg-[var(--bg-recessed)] lg:inline-flex"
            >
              <CollapseRailIcon size={18} />
            </button>

            <BrandLogo
              logoUrl={bundle?.settings.logoImageUrl || DEFAULT_LOGO_URL}
              alt={`Logo ${bundle?.settings.mosqueName ?? "Masjid As-Salman"}`}
              size="md"
            />

            <div className="min-w-0 leading-tight">
              <span className="block truncate font-display text-base font-semibold sm:text-lg">
                <span className="lg:hidden">{currentMeta.label}</span>
                <span className="hidden lg:inline">Panel Panitia As-Salman</span>
              </span>
              <span className="block truncate text-[11px] text-[var(--ink-muted)]">
                Masjid As-Salman · <strong>{session.user?.username ?? "panitia"}</strong>
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Link
              href="/"
              aria-label="Lihat Portal Publik"
              title="Portal Publik"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-ground)] px-2.5 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-recessed)] sm:px-3.5 sm:text-sm"
            >
              <span className="hidden sm:inline">Portal</span>
              <ExternalLinkIcon size={15} />
            </Link>
            <ThemeToggle />
            <button
              type="button"
              onClick={handleLogout}
              className="min-h-[44px] rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--status-danger-border)] hover:bg-[var(--status-danger-bg)] hover:text-[var(--status-danger)] sm:px-3.5 sm:text-sm"
            >
              Keluar
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Desktop Collapsible Sidebar */}
        <aside
          className={`hidden shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 transition-[width] duration-200 lg:block ${
            railCollapsed ? "w-[74px]" : "w-64"
          }`}
        >
          <nav aria-label="Navigasi panel panitia" className="space-y-5">
            {NAV_GROUPS.map((group) => (
              <div key={group}>
                {!railCollapsed && (
                  <p className="mb-2 px-3 text-[11px] font-bold tracking-wider text-[var(--ink-muted)] uppercase">
                    {group}
                  </p>
                )}
                <ul className="space-y-1">
                  {NAV_ITEMS.filter((i) => i.group === group).map((item) => {
                    const active = activeTab === item.id;
                    const IconComp = item.icon;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => setActiveTab(item.id)}
                          aria-current={active ? "page" : undefined}
                          aria-label={railCollapsed ? item.label : undefined}
                          title={railCollapsed ? item.label : undefined}
                          className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 text-left text-sm transition-all duration-150 ${
                            active
                              ? "bg-[var(--brand-primary)] font-semibold text-[var(--brand-on-primary)] shadow-xs"
                              : "text-[var(--ink-secondary)] hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-primary)]"
                          }`}
                        >
                          <IconComp size={18} className="shrink-0" />
                          {!railCollapsed && (
                            <span className="flex flex-1 items-center justify-between gap-2 truncate">
                              <span className="truncate">{item.label}</span>
                              {item.id === "donations" && pendingCount > 0 && (
                                <span
                                  className={`tabular-nums rounded-full px-2 py-0.5 text-xs font-bold ${
                                    active
                                      ? "bg-[var(--brand-on-primary)]/20 text-[var(--brand-on-primary)]"
                                      : "bg-[var(--accent-brass)] text-[var(--accent-on-brass)]"
                                  }`}
                                >
                                  {pendingCount}
                                </span>
                              )}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </aside>

        {/* Main Mobile-First Workspace (safe bottom clearance for bottom nav) */}
        <main
          id="admin-main"
          tabIndex={-1}
          className="min-w-0 flex-1 px-3.5 pt-4 pb-24 sm:px-6 sm:pt-6 lg:p-8"
        >
          <div className="mx-auto max-w-5xl space-y-5">
            {bundle && (
              <section
                aria-label="Ringkasan kas operasional"
                className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4"
              >
                <div className="surface-card p-3 sm:p-4">
                  <p className="text-[11px] font-semibold text-[var(--ink-muted)] sm:text-xs">
                    Terverifikasi
                  </p>
                  <p className="tabular-nums mt-0.5 font-display text-lg font-bold text-[var(--brand-primary)] sm:text-2xl">
                    {formatRupiah(bundle.totals.verifiedTotal)}
                  </p>
                  <p className="text-[11px] text-[var(--ink-muted)]">
                    {bundle.totals.verifiedCount} donasi
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab("donations")}
                  className="surface-card p-3 text-left transition-colors hover:border-[var(--accent-brass)] sm:p-4"
                >
                  <p className="text-[11px] font-semibold text-[var(--ink-muted)] sm:text-xs">
                    Antrean
                  </p>
                  <p className="tabular-nums mt-0.5 font-display text-lg font-bold text-[var(--accent-brass)] sm:text-2xl">
                    {bundle.totals.pendingCount} antrean
                  </p>
                  <p className="tabular-nums truncate text-[11px] text-[var(--ink-muted)]">
                    {formatRupiah(bundle.totals.pendingTotal)}
                  </p>
                </button>

                <div className="surface-card p-3 sm:p-4">
                  <p className="text-[11px] font-semibold text-[var(--ink-muted)] sm:text-xs">
                    Belanja
                  </p>
                  <p className="tabular-nums mt-0.5 font-display text-lg font-bold text-[var(--ink-primary)] sm:text-2xl">
                    {formatRupiah(bundle.totals.disbursedTotal)}
                  </p>
                  <p className="text-[11px] text-[var(--ink-muted)]">
                    {bundle.disbursements.length} pos
                  </p>
                </div>

                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--accent-brass-soft)] p-3 sm:p-4">
                  <p className="text-[11px] font-semibold text-[var(--accent-brass)] sm:text-xs">
                    Saldo Kas
                  </p>
                  <p className="tabular-nums mt-0.5 font-display text-lg font-bold text-[var(--accent-brass)] sm:text-2xl">
                    {formatRupiah(bundle.totals.availableBalance)}
                  </p>
                  <p className="text-[11px] text-[var(--ink-secondary)]">Siap salur</p>
                </div>
              </section>
            )}

            {loadingBundle && !bundle ? (
              <div role="status" className="surface-card space-y-3 p-5">
                <div className="h-5 w-40 animate-pulse rounded bg-[var(--bg-recessed)]" />
                <div className="h-20 w-full animate-pulse rounded-xl bg-[var(--bg-recessed)]" />
                <span className="sr-only">Memuat data operasional panitia...</span>
              </div>
            ) : bundleError ? (
              <div
                role="alert"
                className="rounded-2xl border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-5"
              >
                <p className="font-semibold text-[var(--status-danger)]">{bundleError}</p>
                <button
                  type="button"
                  onClick={() => void loadAllAdminData()}
                  className="mt-3 min-h-[44px] rounded-xl bg-[var(--brand-primary)] px-4 text-sm font-semibold text-[var(--brand-on-primary)]"
                >
                  Muat Ulang Data
                </button>
              </div>
            ) : bundle ? (
              <div key={activeTab} className="animate-tab-panel">
                {activeTab === "donations" && (
                  <DonationsManager
                    donations={bundle.donations}
                    totals={bundle.totals}
                    onRefresh={loadAllAdminData}
                    onNotify={notify}
                  />
                )}
                {activeTab === "disbursements" && (
                  <DisbursementsManager
                    disbursements={bundle.disbursements}
                    onRefresh={loadAllAdminData}
                    onNotify={notify}
                  />
                )}
                {activeTab === "milestones" && (
                  <MilestonesManager
                    milestones={bundle.milestones}
                    onRefresh={loadAllAdminData}
                    onNotify={notify}
                  />
                )}
                {activeTab === "packages" && (
                  <PackagesManager
                    packages={bundle.packages}
                    onRefresh={loadAllAdminData}
                    onNotify={notify}
                  />
                )}
                {activeTab === "settings" && (
                  <SettingsManager
                    settings={bundle.settings}
                    mustChangePassword={Boolean(session.user?.mustChangePassword)}
                    onRefresh={async () => {
                      await checkSession();
                    }}
                    onNotify={notify}
                  />
                )}
              </div>
            ) : null}
          </div>
        </main>
      </div>

      {/* Native-Style Mobile Bottom Navigation Bar (5 thumb-friendly tabs) */}
      <nav
        aria-label="Navigasi bawah panel panitia"
        className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-default)] bg-[var(--bg-surface)]/95 backdrop-blur-md lg:hidden"
        style={{
          paddingBottom: "env(safe-area-inset-bottom, 0px)",
          boxShadow: "0 -6px 20px rgba(17, 31, 25, 0.08)",
        }}
      >
        <ul className="grid grid-cols-5 px-1.5 py-1.5">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            const IconComp = item.icon;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex min-h-[54px] w-full flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-semibold transition-colors ${
                    active
                      ? "bg-[var(--brand-soft)] text-[var(--brand-primary)]"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  <span className="relative">
                    <IconComp size={19} />
                    {item.id === "donations" && pendingCount > 0 && (
                      <span
                        aria-label={`${pendingCount} menunggu verifikasi`}
                        className="tabular-nums absolute -top-1.5 -right-2.5 inline-flex min-w-[18px] items-center justify-center rounded-full bg-[var(--accent-brass)] px-1 text-[10px] font-bold text-[var(--accent-on-brass)]"
                      >
                        {pendingCount}
                      </span>
                    )}
                  </span>
                  <span className="truncate leading-none">{item.shortLabel}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

"use client";

import React, { useState } from "react";
import {
  BankVaultIcon,
  EyeIcon,
  EyeOffIcon,
  ShieldCheckIcon,
  UploadSheetIcon,
} from "@/components/icons/ArchitecturalIcons";
import { SlidingTabs } from "@/components/shared/InteractiveMotion";
import { withBasePath } from "@/lib/paths";
import type { CampaignSettings } from "@/lib/types";

type SettingsSubTab = "rekening" | "identitas" | "visual" | "keamanan";

interface SettingsManagerProps {
  settings: CampaignSettings;
  mustChangePassword: boolean;
  onRefresh: () => Promise<void>;
  onNotify?: (text: string, tone?: "success" | "error") => void;
}

export function SettingsManager({
  settings,
  mustChangePassword,
  onRefresh,
  onNotify,
}: SettingsManagerProps) {
  const [subTab, setSubTab] = useState<SettingsSubTab>("rekening");

  const [mosqueName, setMosqueName] = useState(settings.mosqueName);
  const [schoolName, setSchoolName] = useState(settings.schoolName);
  const [tagline, setTagline] = useState(settings.tagline);
  const [description, setDescription] = useState(settings.description);
  const [targetAmount, setTargetAmount] = useState(
    settings.targetAmount !== null ? String(settings.targetAmount) : ""
  );
  const [bankName, setBankName] = useState(settings.bankName);
  const [bankAccountNumber, setBankAccountNumber] = useState(settings.bankAccountNumber);
  const [bankAccountHolder, setBankAccountHolder] = useState(settings.bankAccountHolder);
  const [committeeAddress, setCommitteeAddress] = useState(settings.committeeAddress);
  const [committeePhone, setCommitteePhone] = useState(settings.committeePhone);
  const [committeeEmail, setCommitteeEmail] = useState(settings.committeeEmail);

  const [qrisFile, setQrisFile] = useState<File | null>(null);
  const [heroFile, setHeroFile] = useState<File | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [pwError, setPwError] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  async function handleSaveSettings(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("mosqueName", mosqueName);
      formData.append("schoolName", schoolName);
      formData.append("tagline", tagline);
      formData.append("description", description);
      formData.append("targetAmount", targetAmount);
      formData.append("bankName", bankName);
      formData.append("bankAccountNumber", bankAccountNumber);
      formData.append("bankAccountHolder", bankAccountHolder);
      formData.append("committeeAddress", committeeAddress);
      formData.append("committeePhone", committeePhone);
      formData.append("committeeEmail", committeeEmail);
      if (qrisFile) formData.append("qrisFile", qrisFile);
      if (heroFile) formData.append("heroFile", heroFile);
      if (logoFile) formData.append("logoFile", logoFile);

      const response = await fetch(withBasePath("/api/admin/settings"), {
        method: "PATCH",
        body: formData,
      });
      const data = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) throw new Error(data.error || "Gagal menyimpan pengaturan.");

      setQrisFile(null);
      setHeroFile(null);
      setLogoFile(null);
      onNotify?.(data.message || "Pengaturan kampanye berhasil disimpan.");
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan pengaturan.");
    } finally {
      setSaving(false);
    }
  }

  async function handlePasswordUpdate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingPw(true);
    setPwError("");
    try {
      const response = await fetch(withBasePath("/api/admin/session"), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) throw new Error(data.error || "Gagal mengganti kata sandi.");

      setCurrentPassword("");
      setNewPassword("");
      onNotify?.(data.message || "Kata sandi akun panitia diperbarui.");
      await onRefresh();
    } catch (err) {
      setPwError(err instanceof Error ? err.message : "Gagal mengganti kata sandi.");
    } finally {
      setSavingPw(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[var(--ink-primary)] sm:text-3xl">
          Pengaturan Kampanye
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          Pilih kategori pengaturan di bawah ini. Perubahan langsung tampil di portal donasi.
        </p>
      </div>

      <SlidingTabs
        items={[
          { id: "rekening", label: "Rekening & RAB", icon: <BankVaultIcon size={15} /> },
          { id: "identitas", label: "Identitas" },
          { id: "visual", label: "Foto & QRIS" },
          { id: "keamanan", label: "Keamanan", icon: <ShieldCheckIcon size={15} /> },
        ]}
        value={subTab}
        onChange={setSubTab}
        ariaLabel="Kategori pengaturan kampanye"
        idPrefix="settings"
      />

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-3.5 text-sm font-medium text-[var(--status-danger)]"
        >
          {error}
        </div>
      )}

      {subTab !== "keamanan" ? (
        <form onSubmit={handleSaveSettings} className="surface-card space-y-5 p-4 sm:p-6">
          {subTab === "rekening" && (
            <div key="set-rekening" className="animate-tab-panel grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="set-target" className="block text-sm font-semibold">
                  Target Dana RAB Total (Rp)
                </label>
                <input
                  id="set-target"
                  type="number"
                  min={0}
                  value={targetAmount}
                  onChange={(e) => setTargetAmount(e.target.value)}
                  placeholder="Contoh: 850000000"
                  className="field-input tabular-nums mt-1.5"
                />
              </div>

              <div>
                <label htmlFor="set-bank-name" className="block text-sm font-semibold">
                  Nama Bank Resmi Panitia
                </label>
                <input
                  id="set-bank-name"
                  type="text"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="Contoh: Bank Syariah Indonesia (BSI)"
                  className="field-input mt-1.5"
                />
              </div>

              <div>
                <label htmlFor="set-bank-num" className="block text-sm font-semibold">
                  Nomor Rekening Panitia
                </label>
                <input
                  id="set-bank-num"
                  type="text"
                  value={bankAccountNumber}
                  onChange={(e) => setBankAccountNumber(e.target.value)}
                  className="field-input font-mono-code mt-1.5"
                />
              </div>

              <div>
                <label htmlFor="set-bank-holder" className="block text-sm font-semibold">
                  Atas Nama Rekening
                </label>
                <input
                  id="set-bank-holder"
                  type="text"
                  value={bankAccountHolder}
                  onChange={(e) => setBankAccountHolder(e.target.value)}
                  placeholder="Panitia Pembangunan Masjid As-Salman"
                  className="field-input mt-1.5"
                />
              </div>
            </div>
          )}

          {subTab === "identitas" && (
            <div key="set-identitas" className="animate-tab-panel grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="set-mosque" className="block text-sm font-semibold">
                  Nama Masjid <span className="text-[var(--status-danger)]">*</span>
                </label>
                <input
                  id="set-mosque"
                  type="text"
                  required
                  value={mosqueName}
                  onChange={(e) => setMosqueName(e.target.value)}
                  className="field-input mt-1.5"
                />
              </div>

              <div>
                <label htmlFor="set-school" className="block text-sm font-semibold">
                  Nama Sekolah / Lembaga <span className="text-[var(--status-danger)]">*</span>
                </label>
                <input
                  id="set-school"
                  type="text"
                  required
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  className="field-input mt-1.5"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="set-tagline" className="block text-sm font-semibold">
                  Judul Utama Halaman Depan
                </label>
                <input
                  id="set-tagline"
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  className="field-input mt-1.5"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="set-desc" className="block text-sm font-semibold">
                  Deskripsi Pengantar
                </label>
                <textarea
                  id="set-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="field-input mt-1.5 min-h-[88px] py-2.5"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="set-address" className="block text-sm font-semibold">
                  Alamat Sekretariat Panitia
                </label>
                <input
                  id="set-address"
                  type="text"
                  value={committeeAddress}
                  onChange={(e) => setCommitteeAddress(e.target.value)}
                  placeholder="Alamat lengkap SMKN 2 Garut"
                  className="field-input mt-1.5"
                />
              </div>

              <div>
                <label htmlFor="set-phone" className="block text-sm font-semibold">
                  WhatsApp Sekretariat
                </label>
                <input
                  id="set-phone"
                  type="text"
                  value={committeePhone}
                  onChange={(e) => setCommitteePhone(e.target.value)}
                  className="field-input mt-1.5"
                />
              </div>

              <div>
                <label htmlFor="set-email" className="block text-sm font-semibold">
                  Email Panitia (Opsional)
                </label>
                <input
                  id="set-email"
                  type="email"
                  value={committeeEmail}
                  onChange={(e) => setCommitteeEmail(e.target.value)}
                  placeholder="panitia@smkn2garut.sch.id"
                  className="field-input mt-1.5"
                />
              </div>
            </div>
          )}

          {subTab === "visual" && (
            <div key="set-visual" className="animate-tab-panel space-y-4">
              {(
                [
                  {
                    id: "set-qris-file",
                    label: "Gambar QRIS Resmi Panitia",
                    file: qrisFile,
                    setFile: setQrisFile,
                    existing: settings.qrisImageUrl,
                    statusText: "QRIS resmi sudah terpasang",
                  },
                  {
                    id: "set-hero-file",
                    label: "Foto / Render Utama Masjid",
                    file: heroFile,
                    setFile: setHeroFile,
                    existing: settings.heroImageUrl,
                    statusText: "Foto utama panitia sudah terpasang",
                  },
                  {
                    id: "set-logo-file",
                    label: "Logo Masjid / SMKN 2 Garut (Opsional)",
                    file: logoFile,
                    setFile: setLogoFile,
                    existing: settings.logoImageUrl,
                    statusText: "Logo resmi sudah terpasang",
                  },
                ] as const
              ).map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-ground)] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      {entry.existing && (
                        <img
                          src={withBasePath(entry.existing)}
                          alt={entry.label}
                          width={44}
                          height={44}
                          className="h-11 w-11 shrink-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] object-contain p-1"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[var(--ink-primary)]">
                          {entry.label}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-[var(--ink-muted)]">
                          {entry.file
                            ? `Siap unggah: ${entry.file.name}`
                            : entry.existing
                              ? entry.statusText
                              : "Format JPG, PNG, atau WEBP"}
                        </p>
                      </div>
                    </div>
                    <label
                      htmlFor={entry.id}
                      className="interactive-pill inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold text-[var(--ink-primary)]"
                    >
                      <UploadSheetIcon size={15} className="text-[var(--brand-primary)]" />
                      <span>{entry.file || entry.existing ? "Ganti File" : "Pilih Berkas"}</span>
                    </label>
                    <input
                      id={entry.id}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => entry.setFile(e.target.files?.[0] ?? null)}
                      className="sr-only"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-end border-t border-[var(--border-subtle)] pt-4">
            <button
              type="submit"
              disabled={saving}
              className="interactive-pill min-h-[48px] w-full rounded-xl bg-[var(--brand-primary)] px-6 text-sm font-semibold text-[var(--brand-on-primary)] shadow-xs hover:bg-[var(--brand-primary-hover)] disabled:opacity-50 sm:w-auto"
            >
              {saving ? "Menyimpan..." : "Simpan Pengaturan"}
            </button>
          </div>
        </form>
      ) : (
        <form
          key="set-keamanan"
          onSubmit={handlePasswordUpdate}
          className="animate-tab-panel surface-card space-y-4 p-4 sm:p-6"
        >
          {mustChangePassword && (
            <p className="rounded-xl border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-3.5 text-sm font-medium text-[var(--status-warning)]">
              Akun masih memakai kata sandi awal instalasi lokal. Segera ganti dengan kata sandi rahasia panitia.
            </p>
          )}

          {pwError && (
            <div
              role="alert"
              className="rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-3.5 text-sm font-medium text-[var(--status-danger)]"
            >
              {pwError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pw-current" className="block text-sm font-semibold">
                Kata Sandi Saat Ini
              </label>
              <div className="relative mt-1.5">
                <input
                  id="pw-current"
                  type={showCurrentPw ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="field-input pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPw((p) => !p)}
                  aria-label={showCurrentPw ? "Sembunyikan kata sandi saat ini" : "Tampilkan kata sandi saat ini"}
                  className="absolute inset-y-0 right-1 flex min-w-[44px] items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                >
                  {showCurrentPw ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="pw-new" className="block text-sm font-semibold">
                Kata Sandi Baru (min. 8 karakter)
              </label>
              <div className="relative mt-1.5">
                <input
                  id="pw-new"
                  type={showNewPw ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="field-input pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPw((p) => !p)}
                  aria-label={showNewPw ? "Sembunyikan kata sandi baru" : "Tampilkan kata sandi baru"}
                  className="absolute inset-y-0 right-1 flex min-w-[44px] items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                >
                  {showNewPw ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
                </button>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={savingPw}
              className="interactive-pill min-h-[48px] w-full rounded-xl bg-[var(--brand-primary)] px-6 text-sm font-semibold text-[var(--brand-on-primary)] disabled:opacity-50 sm:w-auto"
            >
              {savingPw ? "Memperbarui..." : "Perbarui Kata Sandi"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

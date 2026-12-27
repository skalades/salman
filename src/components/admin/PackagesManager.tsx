"use client";

import React, { useState } from "react";
import { EditPenIcon, PlusIcon, TrashIcon } from "@/components/icons/ArchitecturalIcons";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Modal } from "@/components/shared/Modal";
import { formatRupiah } from "@/lib/format";
import { withBasePath } from "@/lib/paths";
import type { WakafPackage } from "@/lib/types";

interface PackagesManagerProps {
  packages: WakafPackage[];
  onRefresh: () => Promise<void>;
  onNotify?: (text: string, tone?: "success" | "error") => void;
}

export function PackagesManager({ packages, onRefresh, onNotify }: PackagesManagerProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [unitLabel, setUnitLabel] = useState("sak");
  const [unitPrice, setUnitPrice] = useState("");
  const [targetQty, setTargetQty] = useState("0");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<WakafPackage | null>(null);
  const [deleting, setDeleting] = useState(false);

  function openCreate() {
    setEditingId(null);
    setName("");
    setUnitLabel("sak");
    setUnitPrice("");
    setTargetQty("0");
    setDescription("");
    setIsActive(true);
    setError("");
    setFormOpen(true);
  }

  function openEdit(pkg: WakafPackage) {
    setEditingId(pkg.id);
    setName(pkg.name);
    setUnitLabel(pkg.unitLabel);
    setUnitPrice(String(pkg.unitPrice));
    setTargetQty(String(pkg.targetQty));
    setDescription(pkg.description);
    setIsActive(pkg.isActive);
    setError("");
    setFormOpen(true);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = {
        name,
        unitLabel,
        unitPrice: Number(unitPrice),
        targetQty: Number(targetQty) || 0,
        description,
        sortOrder: editingId ? 0 : packages.length + 1,
        isActive,
      };
      const url = withBasePath(
        editingId ? `/api/admin/packages/${editingId}` : "/api/admin/packages"
      );
      const method = editingId ? "PATCH" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Gagal menyimpan paket wakaf.");

      setFormOpen(false);
      onNotify?.(editingId ? "Paket wakaf material diperbarui." : "Paket wakaf material ditambahkan.");
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan paket wakaf.");
    } finally {
      setSaving(false);
    }
  }

  async function executeDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setError("");
    try {
      const response = await fetch(withBasePath(`/api/admin/packages/${deleteTarget.id}`), { method: "DELETE" });
      if (!response.ok) throw new Error("Gagal menghapus paket wakaf.");
      setDeleteTarget(null);
      onNotify?.("Paket wakaf dihapus.");
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus paket wakaf.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-xl">
          <h1 className="font-display text-2xl font-semibold text-[var(--ink-primary)] sm:text-3xl">
            Paket Wakaf Material (RAB)
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Kelola daftar material pembangunan sesuai harga satuan RAB resmi untuk kalkulator publik.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="interactive-pill inline-flex min-h-[46px] w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 text-sm font-semibold text-[var(--brand-on-primary)] shadow-xs hover:bg-[var(--brand-primary-hover)] sm:w-auto"
        >
          <PlusIcon size={16} />
          <span>Tambah Paket RAB</span>
        </button>
      </div>

      {error && !formOpen && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-3.5 text-sm font-medium text-[var(--status-danger)]"
        >
          {error}
        </div>
      )}

      {packages.length === 0 ? (
        <div className="surface-card p-6 text-center sm:text-left">
          <p className="font-semibold text-[var(--ink-primary)]">Belum ada paket material RAB.</p>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Ketuk <strong>Tambah Paket RAB</strong> untuk menampilkan item material di kalkulator wakaf.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {packages.map((pkg) => (
            <article key={pkg.id} className="surface-card flex flex-col justify-between p-4 sm:p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <p className="font-display text-lg font-semibold text-[var(--ink-primary)]">
                    {pkg.name}
                  </p>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      pkg.isActive
                        ? "bg-[var(--status-success-bg)] text-[var(--status-success)]"
                        : "bg-[var(--bg-recessed)] text-[var(--ink-muted)]"
                    }`}
                  >
                    {pkg.isActive ? "Aktif" : "Tersembunyi"}
                  </span>
                </div>
                <p className="tabular-nums mt-1 text-sm font-bold text-[var(--accent-brass)]">
                  {formatRupiah(pkg.unitPrice)} / {pkg.unitLabel}
                  {pkg.targetQty > 0 && (
                    <span className="ml-1.5 font-normal text-[var(--ink-muted)]">
                      · Target {pkg.targetQty} {pkg.unitLabel}
                    </span>
                  )}
                </p>
                {pkg.description && (
                  <p className="mt-1.5 text-xs text-[var(--ink-muted)]">{pkg.description}</p>
                )}
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-[var(--border-subtle)] pt-3">
                <button
                  type="button"
                  onClick={() => openEdit(pkg)}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-ground)] px-3 text-xs font-semibold hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
                >
                  <EditPenIcon size={14} />
                  <span>Ubah</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(pkg)}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3 text-xs font-semibold text-[var(--status-danger)]"
                >
                  <TrashIcon size={14} />
                  <span>Hapus</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? "Ubah Paket Material" : "Tambah Paket Material"}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-3 text-sm font-medium text-[var(--status-danger)]"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="pkg-name" className="block text-sm font-semibold">
              Nama Material <span className="text-[var(--status-danger)]">*</span>
            </label>
            <input
              id="pkg-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Semen Portland 50 kg"
              className="field-input mt-1.5"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="pkg-price" className="block text-sm font-semibold">
                Harga Satuan (Rp) <span className="text-[var(--status-danger)]">*</span>
              </label>
              <input
                id="pkg-price"
                type="number"
                min={1000}
                required
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                className="field-input tabular-nums mt-1.5"
              />
            </div>

            <div>
              <label htmlFor="pkg-unit" className="block text-sm font-semibold">
                Satuan <span className="text-[var(--status-danger)]">*</span>
              </label>
              <input
                id="pkg-unit"
                type="text"
                required
                value={unitLabel}
                onChange={(e) => setUnitLabel(e.target.value)}
                placeholder="sak, m2, batang"
                className="field-input mt-1.5"
              />
            </div>
          </div>

          <div>
            <label htmlFor="pkg-qty" className="block text-sm font-semibold">
              Target Kebutuhan (Opsional)
            </label>
            <input
              id="pkg-qty"
              type="number"
              min={0}
              value={targetQty}
              onChange={(e) => setTargetQty(e.target.value)}
              className="field-input tabular-nums mt-1.5"
            />
          </div>

          <div>
            <label htmlFor="pkg-desc" className="block text-sm font-semibold">
              Keterangan Singkat (Opsional)
            </label>
            <input
              id="pkg-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Contoh: Pengecoran kolom lantai utama"
              className="field-input mt-1.5"
            />
          </div>

          <label className="inline-flex min-h-[44px] items-center gap-2 text-sm text-[var(--ink-secondary)]">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 accent-[var(--brand-primary)]"
            />
            <span>Tampilkan di kalkulator wakaf publik</span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="min-h-[44px] rounded-xl border border-[var(--border-default)] bg-[var(--bg-ground)] px-4 text-sm font-semibold"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] rounded-xl bg-[var(--brand-primary)] px-5 text-sm font-semibold text-[var(--brand-on-primary)] disabled:opacity-50"
            >
              {saving ? "Menyimpan..." : editingId ? "Perbarui" : "Simpan Paket"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Paket Wakaf Material?"
        description={
          deleteTarget
            ? `Item "${deleteTarget.name}" (${formatRupiah(deleteTarget.unitPrice)} / ${deleteTarget.unitLabel}) akan dihapus dari kalkulator wakaf.`
            : ""
        }
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void executeDelete()}
      />
    </div>
  );
}

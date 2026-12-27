"use client";

import React, { useRef, useState } from "react";
import {
  EditPenIcon,
  PlusIcon,
  TrashIcon,
  UploadSheetIcon,
} from "@/components/icons/ArchitecturalIcons";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Modal } from "@/components/shared/Modal";
import { MilestoneStatusBadge } from "@/components/shared/StatusBadge";
import { formatRupiah } from "@/lib/format";
import { withBasePath } from "@/lib/paths";
import type { ConstructionMilestone, MilestoneStatus } from "@/lib/types";

interface MilestonesManagerProps {
  milestones: ConstructionMilestone[];
  onRefresh: () => Promise<void>;
  onNotify?: (text: string, tone?: "success" | "error") => void;
}

export function MilestonesManager({
  milestones,
  onRefresh,
  onNotify,
}: MilestonesManagerProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [estimatedCost, setEstimatedCost] = useState("");
  const [progressPercent, setProgressPercent] = useState("0");
  const [status, setStatus] = useState<MilestoneStatus>("planned");
  const [sortOrder, setSortOrder] = useState("0");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<ConstructionMilestone | null>(null);
  const [deleting, setDeleting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function openCreate() {
    setEditingId(null);
    setTitle("");
    setSummary("");
    setEstimatedCost("");
    setProgressPercent("0");
    setStatus("planned");
    setSortOrder(String(milestones.length + 1));
    setPhotoFile(null);
    setError("");
    if (fileRef.current) fileRef.current.value = "";
    setFormOpen(true);
  }

  function openEdit(item: ConstructionMilestone) {
    setEditingId(item.id);
    setTitle(item.title);
    setSummary(item.summary);
    setEstimatedCost(item.estimatedCost !== null ? String(item.estimatedCost) : "");
    setProgressPercent(String(item.progressPercent));
    setStatus(item.status);
    setSortOrder(String(item.sortOrder));
    setPhotoFile(null);
    setError("");
    setFormOpen(true);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("title", title);
      formData.append("summary", summary);
      formData.append("estimatedCost", estimatedCost);
      formData.append("progressPercent", progressPercent);
      formData.append("status", status);
      formData.append("sortOrder", sortOrder);
      if (photoFile) formData.append("photoFile", photoFile);

      const url = withBasePath(
        editingId ? `/api/admin/milestones/${editingId}` : "/api/admin/milestones"
      );
      const method = editingId ? "PATCH" : "POST";

      const response = await fetch(url, { method, body: formData });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Gagal menyimpan tahap pembangunan.");

      setFormOpen(false);
      onNotify?.(editingId ? "Tahap pembangunan diperbarui." : "Tahap pembangunan baru ditambahkan.");
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan tahap pembangunan.");
    } finally {
      setSaving(false);
    }
  }

  async function executeDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setError("");
    try {
      const response = await fetch(withBasePath(`/api/admin/milestones/${deleteTarget.id}`), {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Gagal menghapus tahap pembangunan.");
      setDeleteTarget(null);
      onNotify?.("Tahap pembangunan dihapus.");
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus tahap pembangunan.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-xl">
          <h1 className="font-display text-2xl font-semibold text-[var(--ink-primary)] sm:text-3xl">
            Tahapan Pembangunan Fisik
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Kelola tahapan konstruksi, estimasi RAB, progres lapangan, dan foto dokumentasi.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="interactive-pill inline-flex min-h-[46px] w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 text-sm font-semibold text-[var(--brand-on-primary)] shadow-xs hover:bg-[var(--brand-primary-hover)] sm:w-auto"
        >
          <PlusIcon size={16} />
          <span>Tambah Tahap</span>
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

      {milestones.length === 0 ? (
        <div className="surface-card p-6 text-center sm:text-left">
          <p className="font-semibold text-[var(--ink-primary)]">
            Belum ada tahap pembangunan yang dibuat.
          </p>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Ketuk <strong>Tambah Tahap</strong> untuk memublikasikan progres fisik riil di portal.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {milestones.map((item) => (
            <article key={item.id} className="surface-card flex flex-col justify-between p-4 sm:p-5">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <MilestoneStatusBadge status={item.status} />
                  <span className="tabular-nums rounded-full bg-[var(--brand-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--brand-primary)]">
                    {item.progressPercent}%
                  </span>
                </div>
                <p className="mt-2.5 font-display text-lg font-semibold text-[var(--ink-primary)]">
                  {item.title}
                </p>
                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                  {item.estimatedCost !== null
                    ? `RAB: ${formatRupiah(item.estimatedCost)}`
                    : "Estimasi RAB belum diisi"}
                </p>
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-recessed)]">
                  <div
                    className="h-full rounded-full bg-[var(--brand-primary)] transition-all duration-300"
                    style={{ width: `${item.progressPercent}%` }}
                  />
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-[var(--border-subtle)] pt-3">
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-ground)] px-3 text-xs font-semibold hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
                >
                  <EditPenIcon size={14} />
                  <span>Ubah</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(item)}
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
        title={editingId ? "Ubah Tahap Pembangunan" : "Tambah Tahap Pembangunan"}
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
            <label htmlFor="ms-title" className="block text-sm font-semibold">
              Nama Tahap <span className="text-[var(--status-danger)]">*</span>
            </label>
            <input
              id="ms-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Pekerjaan Pondasi & Sloof"
              className="field-input mt-1.5"
            />
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="ms-status" className="block text-sm font-semibold">
                Status Pekerjaan
              </label>
              <select
                id="ms-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as MilestoneStatus)}
                className="field-input mt-1.5"
              >
                <option value="planned">Direncanakan</option>
                <option value="in_progress">Sedang Dikerjakan</option>
                <option value="completed">Selesai</option>
              </select>
            </div>

            <div>
              <label htmlFor="ms-cost" className="block text-sm font-semibold">
                Estimasi RAB (Rp)
              </label>
              <input
                id="ms-cost"
                type="number"
                min={0}
                value={estimatedCost}
                onChange={(e) => setEstimatedCost(e.target.value)}
                className="field-input tabular-nums mt-1.5"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ms-progress" className="block text-sm font-semibold">
              Progres Fisik ({progressPercent}%)
            </label>
            <div className="mt-1.5 flex items-center gap-3">
              <input
                id="ms-progress"
                type="number"
                min={0}
                max={100}
                value={progressPercent}
                onChange={(e) => setProgressPercent(e.target.value)}
                className="tabular-nums min-h-[46px] w-20 rounded-xl border border-[var(--border-default)] bg-[var(--bg-ground)] px-2 text-center text-sm font-bold"
              />
              <input
                type="range"
                aria-label="Geser persentase progres fisik"
                min={0}
                max={100}
                value={Number(progressPercent) || 0}
                onChange={(e) => setProgressPercent(e.target.value)}
                className="flex-1 accent-[var(--brand-primary)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="ms-order" className="block text-sm font-semibold">
                Urutan Tampil
              </label>
              <input
                id="ms-order"
                type="number"
                min={0}
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="field-input tabular-nums mt-1.5"
              />
            </div>

            <div>
              <label htmlFor="ms-photo" className="block text-sm font-semibold">
                Foto Lapangan
              </label>
              <div className="mt-1.5 flex min-h-[46px] items-center justify-between gap-2 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-ground)] px-3">
                <span className="flex min-w-0 items-center gap-1.5 truncate text-xs text-[var(--ink-secondary)]">
                  <UploadSheetIcon size={15} className="shrink-0 text-[var(--brand-primary)]" />
                  <span className="truncate">{photoFile ? photoFile.name : "Pilih foto"}</span>
                </span>
                <label
                  htmlFor="ms-photo"
                  className="shrink-0 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold"
                >
                  Pilih
                </label>
                <input
                  ref={fileRef}
                  id="ms-photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
                  className="sr-only"
                />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="ms-summary" className="block text-sm font-semibold">
              Ringkasan Pekerjaan Lapangan
            </label>
            <textarea
              id="ms-summary"
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="field-input mt-1.5 min-h-[76px] py-2.5"
            />
          </div>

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
              {saving ? "Menyimpan..." : editingId ? "Perbarui" : "Simpan Tahap"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Tahap Pembangunan?"
        description={
          deleteTarget
            ? `Tahap "${deleteTarget.title}" akan dihapus permanen dari daftar progres pembangunan.`
            : ""
        }
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void executeDelete()}
      />
    </div>
  );
}

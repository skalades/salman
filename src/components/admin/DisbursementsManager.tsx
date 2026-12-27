"use client";

import React, { useRef, useState } from "react";
import {
  ExternalLinkIcon,
  PlusIcon,
  TrashIcon,
  UploadSheetIcon,
} from "@/components/icons/ArchitecturalIcons";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Modal } from "@/components/shared/Modal";
import { formatIndonesianDate, formatRupiah } from "@/lib/format";
import { withBasePath } from "@/lib/paths";
import type { DisbursementRecord } from "@/lib/types";

interface DisbursementsManagerProps {
  disbursements: DisbursementRecord[];
  onRefresh: () => Promise<void>;
  onNotify?: (text: string, tone?: "success" | "error") => void;
}

export function DisbursementsManager({
  disbursements,
  onRefresh,
  onNotify,
}: DisbursementsManagerProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Material Bangunan");
  const [vendorName, setVendorName] = useState("");
  const [amount, setAmount] = useState("");
  const [spentAt, setSpentAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState("");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [receiptPreview, setReceiptPreview] = useState<DisbursementRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DisbursementRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleAdd(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("title", title);
      formData.append("category", category);
      formData.append("vendorName", vendorName);
      formData.append("amount", amount);
      formData.append("spentAt", spentAt);
      formData.append("notes", notes);
      if (receiptFile) formData.append("receiptFile", receiptFile);

      const response = await fetch(withBasePath("/api/admin/disbursements"), {
        method: "POST",
        body: formData,
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Gagal menyimpan pengeluaran.");

      setTitle("");
      setVendorName("");
      setAmount("");
      setNotes("");
      setReceiptFile(null);
      if (fileRef.current) fileRef.current.value = "";
      setFormOpen(false);
      onNotify?.("Catatan pengeluaran berhasil ditambahkan ke buku kas.");
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan pengeluaran.");
    } finally {
      setSubmitting(false);
    }
  }

  async function executeDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setError("");
    try {
      const response = await fetch(withBasePath(`/api/admin/disbursements/${deleteTarget.id}`), {
        method: "DELETE",
      });
      if (!response.ok) {
        throw new Error("Gagal menghapus catatan pengeluaran.");
      }
      setDeleteTarget(null);
      onNotify?.("Catatan pengeluaran dihapus dari buku kas.");
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus catatan pengeluaran.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-xl">
          <h1 className="font-display text-2xl font-semibold text-[var(--ink-primary)] sm:text-3xl">
            Catatan Penggunaan Dana
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Catat setiap belanja material, upah tukang, atau biaya konstruksi beserta foto nota.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setError("");
            setFormOpen(true);
          }}
          className="interactive-pill inline-flex min-h-[46px] w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 text-sm font-semibold text-[var(--brand-on-primary)] shadow-xs hover:bg-[var(--brand-primary-hover)] sm:w-auto"
        >
          <PlusIcon size={16} />
          <span>Catat Belanja Baru</span>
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

      {disbursements.length === 0 ? (
        <div className="surface-card p-6 text-center sm:text-left">
          <p className="font-semibold text-[var(--ink-primary)]">Belum ada pengeluaran tercatat.</p>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Ketuk tombol <strong>Catat Belanja Baru</strong> untuk memasukkan nota belanja pertama.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile-First Card List (Zero Horizontal Scroll) */}
          <div className="space-y-3 md:hidden">
            {disbursements.map((item) => (
              <article key={item.id} className="surface-card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-[var(--ink-muted)]">
                      {formatIndonesianDate(item.spentAt)} · {item.category}
                    </p>
                    <p className="mt-0.5 font-semibold text-[var(--ink-primary)]">{item.title}</p>
                    {item.vendorName && (
                      <p className="mt-0.5 text-xs text-[var(--ink-muted)]">{item.vendorName}</p>
                    )}
                  </div>
                  <p className="tabular-nums shrink-0 font-display text-lg font-bold text-[var(--accent-brass)]">
                    {formatRupiah(item.amount)}
                  </p>
                </div>

                {item.notes && (
                  <p className="mt-2 rounded-lg bg-[var(--bg-ground)] px-3 py-1.5 text-xs text-[var(--ink-secondary)]">
                    {item.notes}
                  </p>
                )}

                <div className="mt-3 flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-3">
                  {item.receiptUrl && (
                    <button
                      type="button"
                      onClick={() => setReceiptPreview(item)}
                      className="min-h-[40px] flex-1 rounded-xl border border-[var(--border-default)] bg-[var(--bg-ground)] px-3 text-xs font-semibold text-[var(--brand-primary)]"
                    >
                      Lihat Nota
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3.5 text-xs font-semibold text-[var(--status-danger)]"
                  >
                    <TrashIcon size={14} />
                    <span>Hapus</span>
                  </button>
                </div>
              </article>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="surface-card hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-[var(--border-default)] bg-[var(--bg-subtle)] text-xs font-semibold text-[var(--ink-muted)]">
                  <tr>
                    <th className="px-4 py-3.5">Tanggal</th>
                    <th className="px-4 py-3.5">Pos Belanja</th>
                    <th className="px-4 py-3.5 text-right">Nominal</th>
                    <th className="px-4 py-3.5 text-right">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {disbursements.map((item) => (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-[var(--bg-ground)]/60"
                    >
                      <td className="px-4 py-3.5 text-xs text-[var(--ink-muted)]">
                        {formatIndonesianDate(item.spentAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[var(--ink-primary)]">{item.title}</p>
                        <p className="text-xs text-[var(--ink-muted)]">
                          {item.category}
                          {item.vendorName ? ` · ${item.vendorName}` : ""}
                        </p>
                      </td>
                      <td className="tabular-nums px-4 py-3.5 text-right font-bold text-[var(--accent-brass)]">
                        {formatRupiah(item.amount)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          {item.receiptUrl && (
                            <button
                              type="button"
                              onClick={() => setReceiptPreview(item)}
                              className="min-h-[38px] rounded-lg border border-[var(--border-default)] bg-[var(--bg-ground)] px-3 text-xs font-semibold text-[var(--brand-primary)]"
                            >
                              Nota
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            className="inline-flex min-h-[38px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-[var(--status-danger)] hover:bg-[var(--status-danger-bg)]"
                          >
                            <TrashIcon size={14} />
                            <span>Hapus</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Popup Form Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Catat Pengeluaran Baru"
        subtitle="Pengeluaran langsung mengurangi Saldo Kas Aktif secara transparan"
      >
        <form onSubmit={handleAdd} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-3 text-sm font-medium text-[var(--status-danger)]"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="disb-title" className="block text-sm font-semibold">
              Uraian Pos Belanja <span className="text-[var(--status-danger)]">*</span>
            </label>
            <input
              id="disb-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Pembelian 40 sak semen untuk sloof"
              className="field-input mt-1.5"
            />
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="disb-amount" className="block text-sm font-semibold">
                Nominal (Rp) <span className="text-[var(--status-danger)]">*</span>
              </label>
              <input
                id="disb-amount"
                type="number"
                min={1000}
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="field-input tabular-nums mt-1.5"
              />
            </div>
            <div>
              <label htmlFor="disb-date" className="block text-sm font-semibold">
                Tanggal Belanja <span className="text-[var(--status-danger)]">*</span>
              </label>
              <input
                id="disb-date"
                type="date"
                required
                value={spentAt}
                onChange={(e) => setSpentAt(e.target.value)}
                className="field-input mt-1.5"
              />
            </div>
            <div>
              <label htmlFor="disb-category" className="block text-sm font-semibold">
                Kategori
              </label>
              <select
                id="disb-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="field-input mt-1.5"
              >
                <option value="Material Bangunan">Material Bangunan</option>
                <option value="Upah Tukang">Upah Tukang</option>
                <option value="Instalasi Air & Listrik">Instalasi Air & Listrik</option>
                <option value="Perlengkapan Ibadah">Perlengkapan Ibadah</option>
                <option value="Operasional Konstruksi">Operasional Konstruksi</option>
              </select>
            </div>
            <div>
              <label htmlFor="disb-vendor" className="block text-sm font-semibold">
                Toko / Penerima (Opsional)
              </label>
              <input
                id="disb-vendor"
                type="text"
                value={vendorName}
                onChange={(e) => setVendorName(e.target.value)}
                className="field-input mt-1.5"
              />
            </div>
          </div>

          <div>
            <label htmlFor="disb-receipt" className="block text-sm font-semibold">
              Foto Nota / Kwitansi (JPG, PNG, PDF)
            </label>
            <div className="mt-1.5 flex items-center justify-between gap-2 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-ground)] p-3">
              <div className="flex min-w-0 items-center gap-2 text-xs text-[var(--ink-secondary)]">
                <UploadSheetIcon size={16} className="shrink-0 text-[var(--brand-primary)]" />
                <span className="truncate">
                  {receiptFile ? receiptFile.name : "Lampirkan foto nota belanja"}
                </span>
              </div>
              <label
                htmlFor="disb-receipt"
                className="inline-flex min-h-[38px] shrink-0 items-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-xs font-semibold"
              >
                {receiptFile ? "Ganti" : "Pilih Berkas"}
              </label>
              <input
                ref={fileRef}
                id="disb-receipt"
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={(e) => setReceiptFile(e.target.files?.[0] ?? null)}
                className="sr-only"
              />
            </div>
          </div>

          <div>
            <label htmlFor="disb-notes" className="block text-sm font-semibold">
              Keterangan Tambahan (Opsional)
            </label>
            <input
              id="disb-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="field-input mt-1.5"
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
              disabled={submitting}
              className="min-h-[44px] rounded-xl bg-[var(--brand-primary)] px-5 text-sm font-semibold text-[var(--brand-on-primary)] disabled:opacity-50"
            >
              {submitting ? "Menyimpan..." : "Simpan Belanja"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(receiptPreview)}
        onClose={() => setReceiptPreview(null)}
        title={receiptPreview ? `Nota: ${receiptPreview.title}` : "Nota Belanja"}
      >
        {receiptPreview && (
          <div className="space-y-3">
            <p className="text-sm text-[var(--ink-muted)]">
              {formatIndonesianDate(receiptPreview.spentAt)} · {formatRupiah(receiptPreview.amount)}
            </p>
            {receiptPreview.receiptUrl.endsWith(".pdf") ? (
              <a
                href={withBasePath(receiptPreview.receiptUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 text-sm font-semibold text-[var(--brand-on-primary)]"
              >
                <span>Buka PDF Nota</span>
                <ExternalLinkIcon size={15} />
              </a>
            ) : (
              <img
                src={withBasePath(receiptPreview.receiptUrl)}
                alt={`Nota ${receiptPreview.title}`}
                className="w-full rounded-xl border border-[var(--border-subtle)] object-contain"
              />
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Catatan Pengeluaran?"
        description={
          deleteTarget
            ? `Pos belanja "${deleteTarget.title}" senilai ${formatRupiah(deleteTarget.amount)} akan dihapus permanen dan saldo kas akan dihitung ulang.`
            : ""
        }
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void executeDelete()}
      />
    </div>
  );
}

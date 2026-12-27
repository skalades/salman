"use client";

import React, { useEffect } from "react";
import { AlertFrameIcon, CheckMarkIcon, CloseMarkIcon } from "@/components/icons/ArchitecturalIcons";

export interface ToastMessage {
  id: number;
  text: string;
  tone?: "success" | "error";
}

interface ToastBannerProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function ToastBanner({ toast, onDismiss }: ToastBannerProps) {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(onDismiss, 4000);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  const isError = toast.tone === "error";

  return (
    <div className="no-print pointer-events-none fixed right-4 bottom-20 left-4 z-50 flex justify-end sm:left-auto lg:bottom-5">
      <div
        role={isError ? "alert" : "status"}
        aria-live={isError ? "assertive" : "polite"}
        className={`animate-toast pointer-events-auto flex max-w-md items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${
          isError
            ? "border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-[var(--status-danger)]"
            : "border-[var(--status-success-border)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
        }`}
        style={{ boxShadow: "var(--shadow-lg)" }}
      >
        <span
          className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
            isError
              ? "bg-[var(--status-danger)] text-white"
              : "bg-[var(--status-success-bg)] text-[var(--status-success)]"
          }`}
        >
          {isError ? <AlertFrameIcon size={15} /> : <CheckMarkIcon size={15} />}
        </span>
        <span className="flex-1 leading-snug">{toast.text}</span>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Tutup notifikasi"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-primary)]"
        >
          <CloseMarkIcon size={15} />
        </button>
      </div>
    </div>
  );
}

"use client";

import React, { useEffect } from "react";
import Link from "next/link";

interface ErrorBoundaryProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: ErrorBoundaryProps) {
  useEffect(() => {
    console.error("Application error boundary caught:", error);
  }, [error]);

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[var(--bg-ground)] px-4 py-12 text-[var(--ink-primary)]">
      <div className="surface-card-elevated w-full max-w-md space-y-5 p-6 text-center sm:p-8">
        <p className="text-xs font-semibold tracking-wider text-[var(--accent-brass)] uppercase">
          Masjid As-Salman · SMKN 2 Garut
        </p>
        <h1 className="font-display text-2xl font-semibold">Terjadi Kendala Sementara</h1>
        <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
          Halaman gagal dimuat dengan sempurna. Data donasi tetap aman. Silakan muat ulang halaman
          atau kembali ke beranda.
        </p>
        <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => reset()}
            className="interactive-pill inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--brand-primary)] px-5 text-sm font-semibold text-[var(--brand-on-primary)] hover:bg-[var(--brand-primary-hover)]"
          >
            Coba Lagi
          </button>
          <Link
            href="/"
            className="interactive-pill inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-5 text-sm font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-recessed)]"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}

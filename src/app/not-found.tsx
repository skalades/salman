import React from "react";
import Link from "next/link";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-[var(--bg-ground)] px-4 py-12 text-[var(--ink-primary)]">
      <div className="surface-card-elevated w-full max-w-md space-y-5 p-6 text-center sm:p-8">
        <p className="font-mono-code text-xs font-bold tracking-wider text-[var(--accent-brass)] uppercase">
          404 · Halaman Tidak Ditemukan
        </p>
        <h1 className="font-display text-2xl font-semibold">
          Tautan yang Anda tuju tidak tersedia
        </h1>
        <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
          Periksa kembali alamat halaman atau kembali ke portal utama donasi Masjid As-Salman SMKN 2
          Garut.
        </p>
        <div className="pt-1">
          <Link
            href="/"
            className="interactive-pill inline-flex min-h-[46px] items-center justify-center rounded-xl bg-[var(--brand-primary)] px-6 text-sm font-semibold text-[var(--brand-on-primary)] hover:bg-[var(--brand-primary-hover)]"
          >
            Kembali ke Portal Utama
          </Link>
        </div>
      </div>
    </div>
  );
}

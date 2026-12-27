"use client";

import React, { useEffect, useState } from "react";
import { MoonIcon, SunIcon } from "@/components/icons/ArchitecturalIcons";

export function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const current = document.documentElement.getAttribute("data-theme");
    setTheme(current === "dark" ? "dark" : "light");
    setMounted(true);
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("assalman_theme", next);
    } catch {
      // Ignore storage failure in restricted browsing contexts.
    }
  }

  const isDark = mounted && theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Ubah ke tema terang" : "Ubah ke tema gelap"}
      aria-pressed={isDark}
      title={isDark ? "Ubah ke tema terang" : "Ubah ke tema gelap"}
      className="interactive-pill inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-recessed)]"
    >
      {isDark ? <SunIcon size={17} className="text-[var(--accent-brass)]" /> : <MoonIcon size={17} />}
    </button>
  );
}

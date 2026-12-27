import React from "react";
import { MosqueArchIcon } from "@/components/icons/ArchitecturalIcons";
import { withBasePath } from "@/lib/paths";

export const DEFAULT_LOGO_URL = "/images/logo-smkn2-garut.png";

type BrandLogoSize = "sm" | "md" | "lg";

interface BrandLogoProps {
  logoUrl?: string | null;
  alt: string;
  size?: BrandLogoSize;
  className?: string;
}

const SIZE_CONFIG: Record<
  BrandLogoSize,
  { containerClass: string; px: number; iconSize: number }
> = {
  sm: { containerClass: "h-8 w-8", px: 32, iconSize: 15 },
  md: { containerClass: "h-10 w-10", px: 40, iconSize: 19 },
  lg: { containerClass: "h-12 w-12", px: 48, iconSize: 22 },
};

/** Renders the configured institution logo or falls back to the mosque arch mark. */
export function BrandLogo({
  logoUrl,
  alt,
  size = "md",
  className = "",
}: BrandLogoProps) {
  const { containerClass, px, iconSize } = SIZE_CONFIG[size];
  const resolvedUrl = logoUrl?.trim() ? withBasePath(logoUrl.trim()) : "";

  if (resolvedUrl) {
    return (
      <img
        src={resolvedUrl}
        alt={alt}
        width={px}
        height={px}
        className={`${containerClass} shrink-0 rounded-lg object-contain ${className}`.trim()}
      />
    );
  }

  return (
    <span
      className={`inline-flex ${containerClass} shrink-0 items-center justify-center rounded-xl bg-[var(--brand-primary)] text-[var(--brand-on-primary)] ${className}`.trim()}
    >
      <MosqueArchIcon size={iconSize} />
    </span>
  );
}

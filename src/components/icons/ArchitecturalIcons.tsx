import React from "react";

interface IconProps {
  className?: string;
  size?: number;
}

const baseProps = (size: number, className?: string) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  className,
  "aria-hidden": true as const,
});

export function OctagramMark({ className, size = 16 }: IconProps) {
  return (
    <svg {...baseProps(size, className)} strokeLinecap="square" strokeLinejoin="miter">
      <rect x="6" y="6" width="12" height="12" />
      <rect x="6" y="6" width="12" height="12" transform="rotate(45 12 12)" />
    </svg>
  );
}

export function MosqueArchIcon({ className, size = 20 }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M4 20H20" />
      <path d="M6 20V11C6 7.5 9 5 12 3.5C15 5 18 7.5 18 11V20" />
      <path d="M9.5 20V14C9.5 12.2 10.7 11 12 10.2C13.3 11 14.5 12.2 14.5 14V20" />
    </svg>
  );
}

export function SunIcon({ className, size = 18 }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5V5M12 19V21.5M2.5 12H5M19 12H21.5M5.3 5.3L7.1 7.1M16.9 16.9L18.7 18.7M18.7 5.3L16.9 7.1M7.1 16.9L5.3 18.7" />
    </svg>
  );
}

export function MoonIcon({ className, size = 18 }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z" />
    </svg>
  );
}

export function MenuLinesIcon({ className, size = 20 }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M4 6.5H20M4 12H20M4 17.5H14" />
    </svg>
  );
}

export function CloseMarkIcon({ className, size = 20 }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M6 6L18 18M18 6L6 18" />
    </svg>
  );
}

export function CopyLedgerIcon({ className, size = 18 }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2" />
      <path d="M15.5 8.5V5.5A1.5 1.5 0 0 0 14 4H5.5A1.5 1.5 0 0 0 4 5.5V14A1.5 1.5 0 0 0 5.5 15.5H8.5" />
    </svg>
  );
}

export function CheckMarkIcon({ className, size = 16 }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M4.5 12.5L9.5 17.5L19.5 6.5" />
    </svg>
  );
}

export function ClockDraftIcon({ className, size = 16 }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12.2L15.3 14" />
    </svg>
  );
}

export function AlertFrameIcon({ className, size = 16 }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M12 3.8L20.8 19.2H3.2L12 3.8Z" />
      <path d="M12 9.5V13.8M12 16.8H12.01" />
    </svg>
  );
}

export function DownloadLedgerIcon({ className, size = 18 }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M12 4V15M7.5 10.5L12 15L16.5 10.5M4.5 19.5H19.5" />
    </svg>
  );
}

export function PrintReceiptIcon({ className, size = 18 }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M6.5 9V4.5H17.5V9" />
      <rect x="4" y="9" width="16" height="8" rx="1.5" />
      <path d="M7.5 14H16.5V19.5H7.5V14Z" />
    </svg>
  );
}

export function SearchLensIcon({ className, size = 18 }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.5 15.5L20 20" />
    </svg>
  );
}

export function UploadSheetIcon({ className, size = 18 }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M12 16V5M7.5 9.5L12 5L16.5 9.5M4.5 19.5H19.5" />
    </svg>
  );
}

export function CollapseRailIcon({ className, size = 18 }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
      <path d="M9.5 4.5V19.5" />
    </svg>
  );
}

export function ArrowRightIcon({ className, size = 18 }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M5 12H19M13.5 6.5L19 12L13.5 17.5" />
    </svg>
  );
}

export function ShieldCheckIcon({ className, size = 18 }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M12 3L4.5 6.2V11.8C4.5 16.4 7.7 20.1 12 21.2C16.3 20.1 19.5 16.4 19.5 11.8V6.2L12 3Z" />
      <path d="M8.8 12.2L11 14.4L15.6 9.8" />
    </svg>
  );
}

export function BankVaultIcon({ className, size = 18 }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M3.5 9.5L12 4.5L20.5 9.5H3.5Z" />
      <path d="M5.5 9.5V17.5M10 9.5V17.5M14 9.5V17.5M18.5 9.5V17.5M3.5 17.5H20.5M2.5 20H21.5" />
    </svg>
  );
}

export function QrCodeIcon({ className, size = 18 }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <rect x="4" y="4" width="6" height="6" rx="1" />
      <rect x="14" y="4" width="6" height="6" rx="1" />
      <rect x="4" y="14" width="6" height="6" rx="1" />
      <path d="M14 14H16.5V16.5H14V14ZM18.5 14H20V16.5M14 19.5H17.5M19.5 18.5V20" />
    </svg>
  );
}

export function DonationsLedgerIcon({ className, size = 18 }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="M8 9H16M8 13H13M8 17H11" />
    </svg>
  );
}

export function DisbursementIcon({ className, size = 18 }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M6 3.5H18V20.5L15 18.5L12 20.5L9 18.5L6 20.5V3.5Z" />
      <path d="M9.5 8.5H14.5M9.5 12H14.5M9.5 15.5H12.5" />
    </svg>
  );
}

export function MilestoneTowerIcon({ className, size = 18 }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M4 20H20" />
      <path d="M6.5 20V10L12 5.5L17.5 10V20" />
      <path d="M10 20V14.5H14V20" />
    </svg>
  );
}

export function WakafBoxIcon({ className, size = 18 }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M12 3.5L20 7.8V16.2L12 20.5L4 16.2V7.8L12 3.5Z" />
      <path d="M12 12V20.5M12 12L20 7.8M12 12L4 7.8" />
    </svg>
  );
}

export function SettingsGearIcon({ className, size = 18 }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 3.5V5.5M12 18.5V20.5M4.5 12H6.5M17.5 12H19.5M6.3 6.3L7.8 7.8M16.2 16.2L17.7 17.7M17.7 6.3L16.2 7.8M7.8 16.2L6.3 17.7" />
    </svg>
  );
}

export function UsersGroupIcon({ className, size = 18 }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <circle cx="9.5" cy="8.5" r="3" />
      <path d="M4 19C4 16 6.4 14 9.5 14C12.6 14 15 16 15 19" />
      <circle cx="16.5" cy="9.5" r="2.2" />
      <path d="M16.5 14C18.7 14 20.5 15.6 20.5 18.2" />
    </svg>
  );
}

export function EyeIcon({ className, size = 18 }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M2.5 12C4.5 8 8 6 12 6C16 6 19.5 8 21.5 12C19.5 16 16 18 12 18C8 18 4.5 16 2.5 12Z" />
      <circle cx="12" cy="12" r="2.8" />
    </svg>
  );
}

export function EyeOffIcon({ className, size = 18 }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M3 3L21 21" />
      <path d="M10.5 6.2A7 7 0 0 1 12 6C16 6 19.5 8 21.5 12C20.5 13.8 19.1 15.3 17.4 16.3" />
      <path d="M6.4 7.7C4.7 8.8 3.4 10.3 2.5 12C4.5 16 8 18 12 18C13.5 18 14.9 17.7 16.2 17.1" />
    </svg>
  );
}

export function TrashIcon({ className, size = 16 }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M4.5 6.5H19.5M9.5 6.5V4.5H14.5V6.5M6.5 6.5L7.3 19.5H16.7L17.5 6.5" />
    </svg>
  );
}

export function EditPenIcon({ className, size = 16 }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M4.5 19.5L8.5 18.5L18.8 8.2L15.8 5.2L5.5 15.5L4.5 19.5Z" />
      <path d="M13.8 7.2L16.8 10.2" />
    </svg>
  );
}

export function PlusIcon({ className, size = 16 }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M12 5V19M5 12H19" />
    </svg>
  );
}

export function MinusIcon({ className, size = 16 }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M5 12H19" />
    </svg>
  );
}

export function ExternalLinkIcon({ className, size = 16 }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M14 4.5H19.5V10M19.5 4.5L11 13M18 14V18.5A1.5 1.5 0 0 1 16.5 20H5.5A1.5 1.5 0 0 1 4 18.5V7.5A1.5 1.5 0 0 1 5.5 6H10" />
    </svg>
  );
}

import type { DonorCategory, DonationStatus, DonationType, MilestoneStatus } from "./types";

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatUniqueCode(code: number): string {
  return String(Math.max(0, Math.floor(code))).padStart(3, "0");
}

export function splitRupiahForUniqueCode(totalAmount: number): {
  prefix: string;
  tail: string;
} {
  const formatted = formatRupiah(totalAmount);
  if (formatted.length <= 3) {
    return { prefix: "", tail: formatted };
  }
  return {
    prefix: formatted.slice(0, -3),
    tail: formatted.slice(-3),
  };
}

/** Normalizes SQLite UTC timestamps (`YYYY-MM-DD HH:MM:SS`) into UTC Date objects. */
export function parseDatabaseDate(iso: string): Date {
  const trimmed = iso.trim();
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(trimmed)) {
    return new Date(`${trimmed.replace(" ", "T")}Z`);
  }
  return new Date(trimmed);
}

export function formatIndonesianDate(iso: string): string {
  const parsed = parseDatabaseDate(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(parsed);
}

export function formatIndonesianDateTime(iso: string): string {
  const parsed = parseDatabaseDate(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(parsed);
}

export function generateDonationCode(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const randomValues = new Uint32Array(4);
  if (typeof globalThis.crypto !== "undefined" && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(randomValues);
  } else {
    for (let i = 0; i < 4; i += 1) {
      randomValues[i] = Math.floor(Math.random() * alphabet.length);
    }
  }
  let suffix = "";
  for (let i = 0; i < 4; i += 1) {
    suffix += alphabet[randomValues[i] % alphabet.length];
  }
  return `ASM-${y}${m}${d}-${suffix}`;
}

export const DONOR_CATEGORY_LABELS: Record<DonorCategory, string> = {
  siswa: "Siswa SMKN 2 Garut",
  guru: "Guru & Staf",
  alumni: "Alumni",
  orang_tua: "Orang Tua / Wali",
  umum: "Masyarakat Umum",
};

export const DONATION_TYPE_LABELS: Record<DonationType, string> = {
  infaq_umum: "Infaq Pembangunan",
  wakaf_material: "Wakaf Material",
  patungan_kelas: "Patungan Kelas / Angkatan",
};

export const DONATION_STATUS_LABELS: Record<DonationStatus, string> = {
  pending: "Menunggu Verifikasi",
  verified: "Terverifikasi",
  rejected: "Perlu Konfirmasi Ulang",
};

export const MILESTONE_STATUS_LABELS: Record<MilestoneStatus, string> = {
  planned: "Direncanakan",
  in_progress: "Sedang Dikerjakan",
  completed: "Selesai",
};

export function escapeCsvCell(value: string | number | null | undefined): string {
  let text = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function triggerCsvDownload(filename: string, headers: string[], rows: Array<Array<string | number>>): void {
  const lines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((row) => row.map(escapeCsvCell).join(",")),
  ];
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

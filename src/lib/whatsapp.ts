import {
  DONATION_TYPE_LABELS,
  DONOR_CATEGORY_LABELS,
  formatRupiah,
  formatUniqueCode,
} from "./format";
import type { CampaignSettings, DonationRecord } from "./types";

export const DEFAULT_COMMITTEE_WHATSAPP = "6285322764810";

/** Normalizes an Indonesian phone string into international `62...` digits for wa.me links. */
export function normalizeIndonesianWhatsApp(phone?: string | null): string {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (!digits) return DEFAULT_COMMITTEE_WHATSAPP;
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("8")) return `62${digits}`;
  return digits;
}

/** Builds a pre-filled WhatsApp confirmation URL addressed to the committee treasurer. */
export function buildDonationWhatsAppUrl(
  donation: DonationRecord,
  settings: CampaignSettings
): string {
  const targetDigits = normalizeIndonesianWhatsApp(settings.committeePhone);
  const categoryLabel = DONOR_CATEGORY_LABELS[donation.category];
  const categoryDetail = donation.classOrBatch
    ? `${categoryLabel} (${donation.classOrBatch})`
    : categoryLabel;
  const donorLine = donation.isAnonymous
    ? `${donation.donorName} (Tampil sebagai Hamba Allah)`
    : donation.donorName;

  const lines: string[] = [
    `Assalamu'alaikum Panitia Pembangunan ${settings.mosqueName} ${settings.schoolName},`,
    "",
    "Saya ingin mengonfirmasi donasi dengan rincian berikut:",
    `- Kode Donasi: ${donation.code}`,
    `- Nama Donatur: ${donorLine}`,
    `- Kategori: ${categoryDetail}`,
    `- Jenis Donasi: ${DONATION_TYPE_LABELS[donation.donationType]}`,
  ];

  if (donation.packageSummary) {
    lines.push(`- Rincian Paket: ${donation.packageSummary}`);
  }

  if (donation.uniqueCode > 0) {
    lines.push(
      `- Nominal + Kode Unik: ${formatRupiah(donation.baseAmount)} + Kode Unik #${formatUniqueCode(donation.uniqueCode)}`
    );
  }

  lines.push(`- Total Transfer: ${formatRupiah(donation.amount)}`);
  lines.push(`- Saluran Pembayaran: ${donation.paymentMethod}`);

  if (donation.prayerMessage) {
    lines.push(`- Doa / Pesan: ${donation.prayerMessage}`);
  }

  lines.push("");
  if (donation.proofUrl) {
    lines.push("Bukti transfer sudah saya unggah melalui portal. Mohon bantuannya untuk verifikasi. Jazakumullahu khairan.");
  } else {
    lines.push("Berikut saya lampirkan bukti transfernya. Mohon bantuannya untuk verifikasi. Jazakumullahu khairan.");
  }

  return `https://wa.me/${targetDigits}?text=${encodeURIComponent(lines.join("\n"))}`;
}

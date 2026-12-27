import { z } from "zod";

export const donationCreateSchema = z.object({
  donorName: z.string().trim().min(2, "Nama donatur minimal 2 karakter").max(120),
  isAnonymous: z.boolean().default(false),
  category: z.enum(["siswa", "guru", "alumni", "orang_tua", "umum"]).default("umum"),
  classOrBatch: z.string().trim().max(80).default(""),
  whatsapp: z.string().trim().max(30).default(""),
  donationType: z.enum(["infaq_umum", "wakaf_material", "patungan_kelas"]).default("infaq_umum"),
  packageSummary: z.string().trim().max(300).default(""),
  amount: z.coerce.number().int().min(1000, "Minimal nominal donasi Rp 1.000").max(10000000000),
  preferredUniqueCode: z.coerce.number().int().min(1).max(999).optional(),
  paymentMethod: z.string().trim().min(2).max(80).default("Transfer Bank"),
  prayerMessage: z.string().trim().max(400).default(""),
});

export const manualDonationCreateSchema = donationCreateSchema.extend({
  adminNote: z.string().trim().max(300).default("Dicatat langsung oleh panitia."),
});

export const donationUpdateSchema = z.object({
  status: z.enum(["pending", "verified", "rejected"]),
  adminNote: z.string().trim().max(300).default(""),
});

export const packageSchema = z.object({
  name: z.string().trim().min(2, "Nama paket minimal 2 karakter").max(120),
  unitLabel: z.string().trim().min(1, "Satuan wajib diisi").max(40),
  unitPrice: z.coerce.number().int().min(1000, "Harga satuan minimal Rp 1.000").max(1000000000),
  targetQty: z.coerce.number().int().min(0).max(1000000).default(0),
  description: z.string().trim().max(300).default(""),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  isActive: z.boolean().default(true),
});

export const milestoneSchema = z.object({
  title: z.string().trim().min(2, "Judul tahap minimal 2 karakter").max(140),
  summary: z.string().trim().max(500).default(""),
  estimatedCost: z.union([z.coerce.number().int().min(0).max(100000000000), z.null()]).optional(),
  progressPercent: z.coerce.number().int().min(0).max(100).default(0),
  status: z.enum(["planned", "in_progress", "completed"]).default("planned"),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
});

export const disbursementSchema = z.object({
  title: z.string().trim().min(2, "Pos pengeluaran wajib diisi").max(160),
  category: z.string().trim().min(2).max(80).default("Material Bangunan"),
  vendorName: z.string().trim().max(120).default(""),
  amount: z.coerce.number().int().min(1000, "Nominal pengeluaran minimal Rp 1.000").max(100000000000),
  spentAt: z.string().trim().min(4, "Tanggal pengeluaran wajib diisi").max(30),
  notes: z.string().trim().max(400).default(""),
});

export const settingsUpdateSchema = z.object({
  mosqueName: z.string().trim().min(2).max(120),
  schoolName: z.string().trim().min(2).max(120),
  tagline: z.string().trim().max(200),
  description: z.string().trim().max(600),
  targetAmount: z.union([z.coerce.number().int().min(0).max(1000000000000), z.null()]),
  bankName: z.string().trim().max(100),
  bankAccountNumber: z.string().trim().max(60),
  bankAccountHolder: z.string().trim().max(120),
  committeeAddress: z.string().trim().max(300),
  committeePhone: z.string().trim().max(40),
  committeeEmail: z.string().trim().max(120),
});

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(4),
    newPassword: z.string().min(8, "Kata sandi baru minimal 8 karakter").max(100),
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: "Kata sandi baru harus berbeda dari kata sandi saat ini.",
    path: ["newPassword"],
  });

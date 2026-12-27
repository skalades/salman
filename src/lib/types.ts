export type DonorCategory = "siswa" | "guru" | "alumni" | "orang_tua" | "umum";
export type DonationType = "infaq_umum" | "wakaf_material" | "patungan_kelas";
export type DonationStatus = "pending" | "verified" | "rejected";
export type MilestoneStatus = "planned" | "in_progress" | "completed";

export interface CampaignSettings {
  id: number;
  mosqueName: string;
  schoolName: string;
  tagline: string;
  description: string;
  targetAmount: number | null;
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  qrisImageUrl: string;
  heroImageUrl: string;
  logoImageUrl: string;
  committeeAddress: string;
  committeePhone: string;
  committeeEmail: string;
  updatedAt: string;
}

export interface WakafPackage {
  id: number;
  name: string;
  unitLabel: string;
  unitPrice: number;
  targetQty: number;
  description: string;
  sortOrder: number;
  isActive: boolean;
  fundedQty?: number;
}

export interface ConstructionMilestone {
  id: number;
  title: string;
  summary: string;
  estimatedCost: number | null;
  progressPercent: number;
  status: MilestoneStatus;
  photoUrl: string;
  sortOrder: number;
  updatedAt: string;
}

export interface DonationRecord {
  id: number;
  code: string;
  donorName: string;
  isAnonymous: boolean;
  category: DonorCategory;
  classOrBatch: string;
  whatsapp: string;
  donationType: DonationType;
  packageSummary: string;
  baseAmount: number;
  uniqueCode: number;
  amount: number;
  paymentMethod: string;
  proofUrl: string;
  prayerMessage: string;
  status: DonationStatus;
  adminNote: string;
  createdAt: string;
  verifiedAt: string | null;
}

export interface PublicDonationRecord {
  id: number;
  code: string;
  displayName: string;
  category: DonorCategory;
  classOrBatch: string;
  donationType: DonationType;
  packageSummary: string;
  baseAmount: number;
  uniqueCode: number;
  amount: number;
  prayerMessage: string;
  createdAt: string;
  verifiedAt: string | null;
}

export interface DisbursementRecord {
  id: number;
  title: string;
  category: string;
  vendorName: string;
  amount: number;
  spentAt: string;
  notes: string;
  receiptUrl: string;
  createdAt: string;
}

export interface CampaignTotals {
  verifiedTotal: number;
  verifiedCount: number;
  pendingTotal: number;
  pendingCount: number;
  disbursedTotal: number;
  availableBalance: number;
}

export interface PublicOverviewResponse {
  settings: CampaignSettings;
  totals: CampaignTotals;
  milestones: ConstructionMilestone[];
  packages: WakafPackage[];
  verifiedDonations: PublicDonationRecord[];
  disbursements: DisbursementRecord[];
}

export interface DonationPrefill {
  amount?: number;
  donationType?: DonationType;
  packageSummary?: string;
  classOrBatch?: string;
  prayerMessage?: string;
  nonce: number;
}

export interface CalculatorTransferPayload {
  amount: number;
  donationType: DonationType;
  packageSummary: string;
  classOrBatch?: string;
}

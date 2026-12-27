import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import type {
  CampaignSettings,
  CampaignTotals,
  ConstructionMilestone,
  DisbursementRecord,
  DonationRecord,
  PublicDonationRecord,
  WakafPackage,
} from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "assalman.sqlite");
const UPLOADS_DIR = path.join(DATA_DIR, "uploads");

declare global {
  // Persist one SQLite handle across Next.js dev hot reloads.
  // eslint-disable-next-line no-var
  var __assalmanDb: DatabaseSync | undefined;
}

export function ensureStorageDirs(): { dataDir: string; uploadsDir: string } {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  return { dataDir: DATA_DIR, uploadsDir: UPLOADS_DIR };
}

export function hashPassword(password: string, existingSalt?: string): string {
  const salt = existingSalt ?? randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const derived = scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

function initializeSchema(db: DatabaseSync): void {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      session_secret TEXT NOT NULL,
      must_change_password INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS campaign_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      mosque_name TEXT NOT NULL,
      school_name TEXT NOT NULL,
      tagline TEXT NOT NULL,
      description TEXT NOT NULL,
      target_amount INTEGER,
      bank_name TEXT NOT NULL DEFAULT '',
      bank_account_number TEXT NOT NULL DEFAULT '',
      bank_account_holder TEXT NOT NULL DEFAULT '',
      qris_image_url TEXT NOT NULL DEFAULT '',
      hero_image_url TEXT NOT NULL DEFAULT '',
      logo_image_url TEXT NOT NULL DEFAULT '',
      committee_address TEXT NOT NULL DEFAULT '',
      committee_phone TEXT NOT NULL DEFAULT '',
      committee_email TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS wakaf_packages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      unit_label TEXT NOT NULL,
      unit_price INTEGER NOT NULL,
      target_qty INTEGER NOT NULL DEFAULT 0,
      description TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS construction_milestones (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      summary TEXT NOT NULL DEFAULT '',
      estimated_cost INTEGER,
      progress_percent INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'planned',
      photo_url TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS donations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      donor_name TEXT NOT NULL,
      is_anonymous INTEGER NOT NULL DEFAULT 0,
      category TEXT NOT NULL DEFAULT 'umum',
      class_or_batch TEXT NOT NULL DEFAULT '',
      whatsapp TEXT NOT NULL DEFAULT '',
      donation_type TEXT NOT NULL DEFAULT 'infaq_umum',
      package_summary TEXT NOT NULL DEFAULT '',
      base_amount INTEGER NOT NULL DEFAULT 0,
      unique_code INTEGER NOT NULL DEFAULT 0,
      amount INTEGER NOT NULL,
      payment_method TEXT NOT NULL DEFAULT 'Transfer Bank',
      proof_url TEXT NOT NULL DEFAULT '',
      prayer_message TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      admin_note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      verified_at TEXT
    );

    CREATE TABLE IF NOT EXISTS disbursements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Material Bangunan',
      vendor_name TEXT NOT NULL DEFAULT '',
      amount INTEGER NOT NULL,
      spent_at TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      receipt_url TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_donations_status ON donations(status);
    CREATE INDEX IF NOT EXISTS idx_donations_created_at ON donations(created_at);
    CREATE INDEX IF NOT EXISTS idx_donations_status_unique_code ON donations(status, unique_code);
    CREATE INDEX IF NOT EXISTS idx_disbursements_spent_at ON disbursements(spent_at);
  `);

  // Safe schema migration for existing SQLite databases.
  const donationCols = db.prepare("PRAGMA table_info(donations)").all() as Array<{ name: string }>;
  const colNames = new Set(donationCols.map((c) => c.name));
  if (!colNames.has("base_amount")) {
    db.exec("ALTER TABLE donations ADD COLUMN base_amount INTEGER NOT NULL DEFAULT 0;");
    db.exec("UPDATE donations SET base_amount = amount WHERE base_amount = 0;");
  }
  if (!colNames.has("unique_code")) {
    db.exec("ALTER TABLE donations ADD COLUMN unique_code INTEGER NOT NULL DEFAULT 0;");
  }

  const existingSettings = db.prepare("SELECT id FROM campaign_settings WHERE id = 1").get();
  if (!existingSettings) {
    db.prepare(`
      INSERT INTO campaign_settings (
        id, mosque_name, school_name, tagline, description, target_amount,
        bank_name, bank_account_number, bank_account_holder,
        qris_image_url, hero_image_url, logo_image_url,
        committee_address, committee_phone, committee_email
      ) VALUES (
        1,
        'Masjid As-Salman',
        'SMKN 2 Garut',
        'Pembangunan Rumah Ibadah Keluarga Besar SMKN 2 Garut',
        'Portal resmi pencatatan infaq, wakaf material, dan laporan transparansi pembangunan Masjid As-Salman SMKN 2 Garut. Seluruh donasi dicatat terbuka dan diverifikasi langsung oleh panitia pembangunan.',
        NULL,
        '',
        '',
        '',
        '',
        '',
        '/images/logo-smkn2-garut.png',
        '',
        '62 853-2276-4810',
        ''
      )
    `).run();
  }

  const existingAdmin = db.prepare("SELECT id FROM admin_users LIMIT 1").get();
  if (!existingAdmin) {
    const envPassword = process.env.ADMIN_INITIAL_PASSWORD?.trim();
    if (process.env.NODE_ENV === "production" && !envPassword) {
      throw new Error(
        "ADMIN_INITIAL_PASSWORD wajib disetel pada environment production sebelum inisialisasi awal."
      );
    }
    const defaultPassword = envPassword || "assalman2026";
    const secret = randomBytes(32).toString("hex");
    db.prepare(`
      INSERT INTO admin_users (username, password_hash, session_secret, must_change_password)
      VALUES (?, ?, ?, 1)
    `).run("panitia", hashPassword(defaultPassword), secret);
  }
}

export function getDb(): DatabaseSync {
  if (!globalThis.__assalmanDb) {
    ensureStorageDirs();
    const db = new DatabaseSync(DB_PATH);
    initializeSchema(db);
    globalThis.__assalmanDb = db;
  }
  return globalThis.__assalmanDb;
}

export function checkDbHealth(): boolean {
  ensureStorageDirs();
  const db = getDb();
  const row = db.prepare("SELECT 1 AS ok").get() as { ok?: number } | undefined;
  return row?.ok === 1;
}

export function runInImmediateTransaction<T>(fn: (db: DatabaseSync) => T): T {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE;");
  try {
    const result = fn(db);
    db.exec("COMMIT;");
    return result;
  } catch (error) {
    try {
      db.exec("ROLLBACK;");
    } catch {
      // Ignore rollback errors after a failed transaction.
    }
    throw error;
  }
}

export function getAdminSigningSecret(): string {
  const db = getDb();
  const row = db.prepare("SELECT session_secret FROM admin_users LIMIT 1").get() as
    | { session_secret: string }
    | undefined;
  if (!row?.session_secret) {
    throw new Error("Admin session signing secret is missing.");
  }
  return row.session_secret;
}

export function getCampaignSettings(): CampaignSettings {
  const db = getDb();
  const row = db.prepare("SELECT * FROM campaign_settings WHERE id = 1").get() as Record<string, unknown>;
  return {
    id: Number(row.id),
    mosqueName: String(row.mosque_name ?? "Masjid As-Salman"),
    schoolName: String(row.school_name ?? "SMKN 2 Garut"),
    tagline: String(row.tagline ?? ""),
    description: String(row.description ?? ""),
    targetAmount: row.target_amount === null || row.target_amount === undefined ? null : Number(row.target_amount),
    bankName: String(row.bank_name ?? ""),
    bankAccountNumber: String(row.bank_account_number ?? ""),
    bankAccountHolder: String(row.bank_account_holder ?? ""),
    qrisImageUrl: String(row.qris_image_url ?? ""),
    heroImageUrl: String(row.hero_image_url ?? ""),
    logoImageUrl: String(row.logo_image_url ?? ""),
    committeeAddress: String(row.committee_address ?? ""),
    committeePhone: String(row.committee_phone ?? ""),
    committeeEmail: String(row.committee_email ?? ""),
    updatedAt: String(row.updated_at ?? ""),
  };
}

export function getCampaignTotals(): CampaignTotals {
  const db = getDb();
  const verified = db
    .prepare("SELECT COALESCE(SUM(amount), 0) AS total, COUNT(*) AS cnt FROM donations WHERE status = 'verified'")
    .get() as { total: number; cnt: number };
  const pending = db
    .prepare("SELECT COALESCE(SUM(amount), 0) AS total, COUNT(*) AS cnt FROM donations WHERE status = 'pending'")
    .get() as { total: number; cnt: number };
  const disbursed = db
    .prepare("SELECT COALESCE(SUM(amount), 0) AS total FROM disbursements")
    .get() as { total: number };

  const verifiedTotal = Number(verified.total ?? 0);
  const disbursedTotal = Number(disbursed.total ?? 0);

  return {
    verifiedTotal,
    verifiedCount: Number(verified.cnt ?? 0),
    pendingTotal: Number(pending.total ?? 0),
    pendingCount: Number(pending.cnt ?? 0),
    disbursedTotal,
    availableBalance: verifiedTotal - disbursedTotal,
  };
}

export function listWakafPackages(activeOnly = false): WakafPackage[] {
  const db = getDb();
  const sql = activeOnly
    ? "SELECT * FROM wakaf_packages WHERE is_active = 1 ORDER BY sort_order ASC, id ASC"
    : "SELECT * FROM wakaf_packages ORDER BY sort_order ASC, id ASC";
  const rows = db.prepare(sql).all() as Array<Record<string, unknown>>;
  return rows.map((row) => ({
    id: Number(row.id),
    name: String(row.name),
    unitLabel: String(row.unit_label),
    unitPrice: Number(row.unit_price),
    targetQty: Number(row.target_qty),
    description: String(row.description ?? ""),
    sortOrder: Number(row.sort_order ?? 0),
    isActive: Number(row.is_active) === 1,
  }));
}

export function listMilestones(): ConstructionMilestone[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM construction_milestones ORDER BY sort_order ASC, id ASC")
    .all() as Array<Record<string, unknown>>;
  return rows.map((row) => ({
    id: Number(row.id),
    title: String(row.title),
    summary: String(row.summary ?? ""),
    estimatedCost:
      row.estimated_cost === null || row.estimated_cost === undefined ? null : Number(row.estimated_cost),
    progressPercent: Number(row.progress_percent ?? 0),
    status: String(row.status) as ConstructionMilestone["status"],
    photoUrl: String(row.photo_url ?? ""),
    sortOrder: Number(row.sort_order ?? 0),
    updatedAt: String(row.updated_at ?? ""),
  }));
}

export function getNextUniqueCode(dbInstance?: DatabaseSync, preferredCode?: number): number {
  const db = dbInstance ?? getDb();
  const pendingRows = db
    .prepare("SELECT unique_code FROM donations WHERE status = 'pending' AND unique_code > 0")
    .all() as Array<{ unique_code: number }>;
  const activePending = new Set(pendingRows.map((r) => Number(r.unique_code)));

  if (
    preferredCode !== undefined &&
    Number.isInteger(preferredCode) &&
    preferredCode >= 1 &&
    preferredCode <= 999 &&
    !activePending.has(preferredCode)
  ) {
    return preferredCode;
  }

  const lastRow = db
    .prepare(
      "SELECT unique_code FROM donations WHERE unique_code > 0 ORDER BY id DESC LIMIT 1"
    )
    .get() as { unique_code: number } | undefined;

  const startCandidate = lastRow ? (Number(lastRow.unique_code) % 999) + 1 : 1;
  for (let offset = 0; offset < 999; offset += 1) {
    const candidate = ((startCandidate - 1 + offset) % 999) + 1;
    if (!activePending.has(candidate)) {
      return candidate;
    }
  }
  return startCandidate;
}

export function mapDonationRow(row: Record<string, unknown>): DonationRecord {
  const amount = Number(row.amount);
  const uniqueCode = Number(row.unique_code ?? 0);
  const rawBase = Number(row.base_amount ?? 0);
  const baseAmount = rawBase > 0 ? rawBase : Math.max(0, amount - uniqueCode);

  return {
    id: Number(row.id),
    code: String(row.code),
    donorName: String(row.donor_name),
    isAnonymous: Number(row.is_anonymous) === 1,
    category: String(row.category) as DonationRecord["category"],
    classOrBatch: String(row.class_or_batch ?? ""),
    whatsapp: String(row.whatsapp ?? ""),
    donationType: String(row.donation_type) as DonationRecord["donationType"],
    packageSummary: String(row.package_summary ?? ""),
    baseAmount,
    uniqueCode,
    amount,
    paymentMethod: String(row.payment_method ?? ""),
    proofUrl: String(row.proof_url ?? ""),
    prayerMessage: String(row.prayer_message ?? ""),
    status: String(row.status) as DonationRecord["status"],
    adminNote: String(row.admin_note ?? ""),
    createdAt: String(row.created_at ?? ""),
    verifiedAt: row.verified_at ? String(row.verified_at) : null,
  };
}

export function listPublicVerifiedDonations(): PublicDonationRecord[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM donations WHERE status = 'verified' ORDER BY COALESCE(verified_at, created_at) DESC, id DESC")
    .all() as Array<Record<string, unknown>>;
  return rows.map((row) => {
    const rec = mapDonationRow(row);
    return {
      id: rec.id,
      code: rec.code,
      displayName: rec.isAnonymous ? "Hamba Allah" : rec.donorName,
      category: rec.category,
      classOrBatch: rec.classOrBatch,
      donationType: rec.donationType,
      packageSummary: rec.packageSummary,
      baseAmount: rec.baseAmount,
      uniqueCode: rec.uniqueCode,
      amount: rec.amount,
      prayerMessage: rec.prayerMessage,
      createdAt: rec.createdAt,
      verifiedAt: rec.verifiedAt,
    };
  });
}

export function listAllDonations(): DonationRecord[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM donations ORDER BY created_at DESC, id DESC")
    .all() as Array<Record<string, unknown>>;
  return rows.map(mapDonationRow);
}

export function listDisbursements(): DisbursementRecord[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM disbursements ORDER BY spent_at DESC, id DESC")
    .all() as Array<Record<string, unknown>>;
  return rows.map((row) => ({
    id: Number(row.id),
    title: String(row.title),
    category: String(row.category ?? ""),
    vendorName: String(row.vendor_name ?? ""),
    amount: Number(row.amount),
    spentAt: String(row.spent_at ?? ""),
    notes: String(row.notes ?? ""),
    receiptUrl: String(row.receipt_url ?? ""),
    createdAt: String(row.created_at ?? ""),
  }));
}

import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const DB_PATH = path.join(process.cwd(), "data", "assalman.sqlite");
const PACKAGE_SUMMARY = "Renovasi Masjid - Pembangunan Lantai 2";
const ADMIN_NOTE =
  "Diimpor dari Laporan Dana Donasi Renovasi Mesjid Salman (Pembangunan Lantai 2)";

/**
 * Daftar donatur terverifikasi dari poster Laporan Dana Donasi
 * Renovasi Mesjid Salman SMKN 2 Garut (Pembangunan Lantai 2).
 *
 * Tambahkan baris baru di bagian bawah array lalu jalankan `npm run seed`.
 * Proses bersifat idempoten berdasarkan `code`.
 */
const POSTER_DONATIONS = [
  {
    code: "ASM-20261217-L201",
    donorName: "Bapak Mustopa",
    isAnonymous: false,
    category: "umum",
    classOrBatch: "",
    amount: 100_000,
    paymentMethod: "Transfer Bank",
    timestamp: "2026-12-17 09:01:00",
  },
  {
    code: "ASM-20261217-L202",
    donorName: "Ibu Ema",
    isAnonymous: false,
    category: "umum",
    classOrBatch: "Pengawas",
    amount: 1_000_000,
    paymentMethod: "Transfer Bank",
    timestamp: "2026-12-17 09:02:00",
  },
  {
    code: "ASM-20261217-L203",
    donorName: "Hamba Allah",
    isAnonymous: true,
    category: "umum",
    classOrBatch: "",
    amount: 500_000,
    paymentMethod: "Transfer Bank",
    timestamp: "2026-12-17 09:03:00",
  },
  {
    code: "ASM-20261217-L204",
    donorName: "Ibu Nisa",
    isAnonymous: false,
    category: "umum",
    classOrBatch: "",
    amount: 1_000_000,
    paymentMethod: "Transfer Bank",
    timestamp: "2026-12-17 09:04:00",
  },
  {
    code: "ASM-20261217-L205",
    donorName: "Hamba Allah",
    isAnonymous: true,
    category: "umum",
    classOrBatch: "",
    amount: 100_000,
    paymentMethod: "Transfer Bank",
    timestamp: "2026-12-17 09:05:00",
  },
  {
    code: "ASM-20261217-L206",
    donorName: "M Ghifari",
    isAnonymous: false,
    category: "umum",
    classOrBatch: "",
    amount: 20_000,
    paymentMethod: "Transfer Bank",
    timestamp: "2026-12-17 09:06:00",
  },
  {
    code: "ASM-20261217-L207",
    donorName: "Damaiga",
    isAnonymous: false,
    category: "umum",
    classOrBatch: "",
    amount: 500_000,
    paymentMethod: "Transfer Bank",
    timestamp: "2026-12-17 09:07:00",
  },
  {
    code: "ASM-20261217-L208",
    donorName: "Rama Mashrip",
    isAnonymous: false,
    category: "umum",
    classOrBatch: "",
    amount: 1_200_000,
    paymentMethod: "Transfer Bank",
    timestamp: "2026-12-17 09:08:00",
  },
  {
    code: "ASM-20261217-L209",
    donorName: "Ibu Nia Rahmania",
    isAnonymous: false,
    category: "umum",
    classOrBatch: "",
    amount: 500_000,
    paymentMethod: "Transfer Bank",
    timestamp: "2026-12-17 09:09:00",
  },
  {
    code: "ASM-20261217-L210",
    donorName: "Bapak Kustiawan",
    isAnonymous: false,
    category: "umum",
    classOrBatch: "",
    amount: 100_000,
    paymentMethod: "Transfer Bank",
    timestamp: "2026-12-17 09:10:00",
  },
  {
    code: "ASM-20261217-L211",
    donorName: "Bapak Zamzam",
    isAnonymous: false,
    category: "umum",
    classOrBatch: "",
    amount: 200_000,
    paymentMethod: "Transfer Bank",
    timestamp: "2026-12-17 09:11:00",
  },
  {
    code: "ASM-20261217-L212",
    donorName: "Bapak Nur Alfurqon",
    isAnonymous: false,
    category: "guru",
    classOrBatch: "Kepala Sekolah",
    amount: 1_000_000,
    paymentMethod: "Transfer Bank",
    timestamp: "2026-12-17 09:12:00",
  },
  {
    code: "ASM-20261217-L213",
    donorName: "Ibu Santi Widiastuti",
    isAnonymous: false,
    category: "umum",
    classOrBatch: "",
    amount: 500_000,
    paymentMethod: "Transfer Bank",
    timestamp: "2026-12-17 09:13:00",
  },
  {
    code: "ASM-20261217-L214",
    donorName: "Hamba Allah",
    isAnonymous: true,
    category: "umum",
    classOrBatch: "",
    amount: 30_000,
    paymentMethod: "Transfer Bank",
    timestamp: "2026-12-17 09:14:00",
  },
  {
    code: "ASM-20261217-L215",
    donorName: "Parkir Kegiatan UT",
    isAnonymous: false,
    category: "umum",
    classOrBatch: "",
    amount: 312_000,
    paymentMethod: "Tunai / Kegiatan Sekolah",
    timestamp: "2026-12-17 09:15:00",
  },
  {
    code: "ASM-20261217-L216",
    donorName: "Ibu Yuli Aulia Rosdiani",
    isAnonymous: false,
    category: "umum",
    classOrBatch: "",
    amount: 1_000_000,
    paymentMethod: "Transfer Bank",
    timestamp: "2026-12-17 09:16:00",
  },
  {
    code: "ASM-20261217-L217",
    donorName: "Ibu Utami Kaniawati",
    isAnonymous: false,
    category: "umum",
    classOrBatch: "",
    amount: 250_000,
    paymentMethod: "Transfer Bank",
    timestamp: "2026-12-17 09:17:00",
  },
  {
    code: "ASM-20261217-L218",
    donorName: "Ibu Nurwita",
    isAnonymous: false,
    category: "umum",
    classOrBatch: "",
    amount: 250_000,
    paymentMethod: "Transfer Bank",
    timestamp: "2026-12-17 09:18:00",
  },
  {
    code: "ASM-20261217-L219",
    donorName: "Ibu Wildani Inayati",
    isAnonymous: false,
    category: "umum",
    classOrBatch: "",
    amount: 150_000,
    paymentMethod: "Transfer Bank",
    timestamp: "2026-12-17 09:19:00",
  },
  {
    code: "ASM-20261217-L220",
    donorName: "Ibu Ila Lailatul Fajriyah",
    isAnonymous: false,
    category: "umum",
    classOrBatch: "",
    amount: 1_500_000,
    paymentMethod: "Transfer Bank",
    timestamp: "2026-12-17 09:20:00",
  },
  {
    code: "ASM-20261217-L221",
    donorName: "Ibu Desy Damayanti",
    isAnonymous: false,
    category: "umum",
    classOrBatch: "",
    amount: 50_000,
    paymentMethod: "Transfer Bank",
    timestamp: "2026-12-17 09:21:00",
  },
  {
    code: "ASM-20261217-L222",
    donorName: "Hamba Allah",
    isAnonymous: true,
    category: "umum",
    classOrBatch: "",
    amount: 600_000,
    paymentMethod: "Transfer Bank",
    timestamp: "2026-12-17 09:22:00",
  },
];

function formatRupiah(value) {
  return `Rp ${Number(value).toLocaleString("id-ID")}`;
}

function seedDonations() {
  if (!fs.existsSync(DB_PATH)) {
    throw new Error(
      `Database belum tersedia di ${DB_PATH}. Jalankan server terlebih dahulu agar skema terinisialisasi.`
    );
  }

  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA busy_timeout = 5000;");

  const insertStmt = db.prepare(`
    INSERT INTO donations (
      code,
      donor_name,
      is_anonymous,
      category,
      class_or_batch,
      whatsapp,
      donation_type,
      package_summary,
      base_amount,
      unique_code,
      amount,
      payment_method,
      proof_url,
      prayer_message,
      status,
      admin_note,
      created_at,
      verified_at
    ) VALUES (
      ?, ?, ?, ?, ?, '', 'infaq_umum', ?, ?, 0, ?, ?, '', '', 'verified', ?, ?, ?
    )
    ON CONFLICT(code) DO NOTHING
  `);

  let inserted = 0;
  let skipped = 0;

  db.exec("BEGIN IMMEDIATE;");
  try {
    for (const row of POSTER_DONATIONS) {
      const result = insertStmt.run(
        row.code,
        row.donorName,
        row.isAnonymous ? 1 : 0,
        row.category,
        row.classOrBatch,
        PACKAGE_SUMMARY,
        row.amount,
        row.amount,
        row.paymentMethod,
        ADMIN_NOTE,
        row.timestamp,
        row.timestamp
      );
      if (result.changes > 0) {
        inserted += 1;
      } else {
        skipped += 1;
      }
    }
    db.exec("COMMIT;");
  } catch (error) {
    try {
      db.exec("ROLLBACK;");
    } catch {
      // Ignore rollback errors.
    }
    db.close();
    throw error;
  }

  const summary = db
    .prepare(
      "SELECT COUNT(*) AS cnt, COALESCE(SUM(amount), 0) AS total FROM donations WHERE status = 'verified'"
    )
    .get();
  const posterTotal = POSTER_DONATIONS.reduce((sum, item) => sum + item.amount, 0);

  db.close();

  console.log(`Seed selesai: ${inserted} baris baru ditambahkan, ${skipped} baris sudah ada.`);
  console.log(`Total array seeder (${POSTER_DONATIONS.length} donatur): ${formatRupiah(posterTotal)}`);
  console.log(`Total terverifikasi di DB (${summary.cnt} donatur): ${formatRupiah(summary.total)}`);
}

seedDonations();

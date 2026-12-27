# DESIGN.md — Sistem Pengumpulan Donasi Masjid As-Salman SMKN 2 Garut

## Design Read
Reading this as: Interactive mosque construction donation portal and transparency ledger for the SMKN 2 Garut community (siswa, guru, alumni, orang tua, dan donatur umum), in a warm architectural editorial style grounded in carved stone, deep emerald, and muted brass, dial **ENERGY 2 / RHYTHM 3 / MOTION 2**.

## Identity & Character
- **Product:** Portal Donasi & Transparansi Pembangunan Masjid As-Salman SMKN 2 Garut.
- **Voice:** Khidmat, transparan, langsung pada fakta, hangat tanpa basa-basi pemasaran. Seluruh angka, rekening, foto, dan progres berasal dari basis data riil panitia atau ditampilkan sebagai placeholder jujur yang diberi label jelas.
- **Identity Motif:** Garis lengkung mihrab arsitektural, garis pemisah kuningan dengan ornamen segi delapan (rub-el-hizb) tipis, dan ikon garis miter bergaya gambar kerja arsitektur (bukan ikon bulat standar Lucide).

## Three Dials
- **ENERGY: 2 (Balanced)** — Hadir berwibawa dan hangat dengan tipografi serif editorial serta kontras material batu-zamrud; tidak dingin seperti formulir birokrasi dan tidak riuh seperti portofolio eksperimental.
- **RHYTHM: 3 (Asymmetric, Mixed Compositions)** — Setiap seksi menggunakan komposisi berbeda sesuai kebutuhan kontennya: hero asimetris 60/40 dengan kanvas elevasi arsitektural, pita ringkasan ledger datar, penjelajah tahap pembangunan dua kolom interaktif, kalkulator wakaf material bertipe workbench, formulir donasi terstruktur berpanel samping, tabel transparansi dengan tab dan filter riil, serta pelacakan donasi ringkas.
- **MOTION: 2 (Scroll-reveal & Purposeful Transitions)** — Transisi halus pada perpindahan tab, kalkulasi nominal, pembukaan modal, dan reveal sekali jalan saat elemen masuk viewport. Nol animasi loop/pulse tak berujung. Seluruh gerak non-esensial berhenti pada `prefers-reduced-motion: reduce`.

## Color System (R-29: 2 Core Colors + 1 Accent + Warm Stone Neutrals)
All pairings verified mathematically with `contrast-check.py` (WCAG AA 4.5:1 normal text, 3.0:1 large text & UI borders).

### Light Mode (Default — Batu Kapur Hangat)
- `--bg-ground`: `#F7F3EC` (warm limestone cream)
- `--bg-surface`: `#FFFDF9` (clean parchment surface)
- `--bg-recessed`: `#EFE8DC` (travertine stone band)
- `--ink-primary`: `#1A221E` (14.70:1 on ground)
- `--ink-muted`: `#4A5650` (6.93:1 on ground, 6.30:1 on recessed)
- `--brand-primary`: `#0F3D2E` (deep emerald; 10.99:1 on ground; `#FFFDF9` text on it = 11.97:1)
- `--brand-primary-hover`: `#0B2E22`
- `--accent-brass`: `#7A4F0B` (muted architectural brass; 6.43:1 on ground, 7.01:1 on surface; `#FFFDF9` text on it = 7.01:1)
- `--border-subtle`: `#D6CCBC` (quiet structural hairline)
- `--border-strong`: `#70685A` (interactive inputs & control outlines; 4.97:1 on ground)
- `--status-success`: `#145A32` (7.48:1 on ground)
- `--status-warning`: `#7A4F0B` (6.43:1 on ground)
- `--status-danger`: `#9E1B1B` (7.23:1 on ground)

### Dark Mode (Sanctuary Night — Batu Zamrud Gelap)
- `--bg-ground`: `#0E1613`
- `--bg-surface`: `#16221D`
- `--bg-recessed`: `#1E2E27`
- `--ink-primary`: `#F3EFE6` (16.01:1 on ground)
- `--ink-muted`: `#B8C4BC` (10.20:1 on ground, 7.90:1 on recessed)
- `--brand-primary`: `#7BD4B2` (10.41:1 on ground; `#0B1A14` text on it = 10.15:1)
- `--brand-primary-hover`: `#96E0C3`
- `--accent-brass`: `#E2B259` (9.40:1 on ground, 8.39:1 on surface; `#0E1613` text on it = 9.40:1)
- `--border-subtle`: `#2A3D35`
- `--border-strong`: `#6E857A` (4.14:1 on surface, exceeds 3:1 non-text contrast)
- `--status-success`: `#7CE0A6` (10.21:1 on surface)
- `--status-warning`: `#E2B259` (8.39:1 on surface)
- `--status-danger`: `#F59A9A` (7.79:1 on surface)

## Typography (R-06)
- **Display / Headings:** `Newsreader` (serif editorial) — menghadirkan karakter prasasti wakaf dan arsitektur yang tenang serta bermartabat.
- **UI / Body / Financial Tables:** `Plus Jakarta Sans` — tipografi asal Indonesia dengan keterbacaan tinggi pada layar ponsel dan dukungan `tabular-nums` untuk ketepatan baca angka Rupiah.
- **Fluid Type Scale:** Menggunakan `clamp()` agar teks menyesuaikan dari layar ponsel 360px hingga desktop 1440px tanpa melonjak atau meluap saat zoom 200%.

## Surface, Radius & Elevation Rules (R-10, R-11, R-12, R-13)
- **Radius System:** Tajam-arsitektural dan berjenjang: `2px` untuk tombol sekunder & tag status, `4px` untuk input & kartu struktural, `8px` untuk panel interaksi utama, dan lengkung atas khusus (`rounded-t-[160px]`) hanya pada bingkai foto/elevasi masjid di Hero. Tidak ada elemen serba pill.
- **Shadow:** Hanya dipakai pada modal dialog, dropdown/drawer aktif, dan panel ringkasan kalkulator saat mengambang di desktop (maksimal 2 tingkat elevasi). Mayoritas elemen duduk datar di atas bidang batu dengan garis tepi tipis.
- **Glassmorphism:** Tidak dipakai secara massal; hanya latar tipis semi-transparan dengan blur halus pada sticky header (1 elemen saja, memenuhi batas R-10).
- **Glow:** Tidak dipakai (0 elemen).

## Written Purpose Log (R-31)
- **Warna:** Batu kapur hangat, zamrud tua, dan kuningan redup dipilih karena merepresentasikan material arsitektur masjid tropis yang teduh dan terpercaya, sekaligus memberi kontras tinggi untuk pembacaan angka donasi.
- **Tipografi:** Newsreader memberi bobot editorial pada judul pembangunan, sementara Plus Jakarta Sans menjaga kejelasan formulir, nominal Rupiah, dan keterbacaan mobile.
- **Tata Letak:** Komposisi bervariasi per seksi (hero asimetris, pita ledger, penjelajah tahap, workbench kalkulator, form dua kolom, tabel transparansi) agar setiap fungsi donasi tampil sesuai tugasnya, bukan seragam seperti template kartu.
- **Spasi:** Skala spasi lega pada desktop dan ringkas pada mobile dipakai sebagai pemisah struktur antar bagian sehingga halaman tidak perlu menumpuk kotak di dalam kotak.
- **Ikon:** Ikon SVG khusus bergaya garis arsitektural miter dibuat langsung untuk menggantikan set ikon generik dan hanya muncul saat memperjelas tindakan atau kategori material.
- **Aset Visual:** Foto utama masjid menggunakan elemen `<img>` `fetchpriority="high"` yang menampilkan sketsa elevasi arsitektural jujur berlabel sementara sampai panitia mengunggah foto/render resmi lewat Panel Panitia.

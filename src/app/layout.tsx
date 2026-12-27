import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Newsreader, Plus_Jakarta_Sans } from "next/font/google";
import { getPublicSiteBaseUrl, withBasePath } from "@/lib/paths";
import "./globals.css";

const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-newsreader",
  display: "swap",
  style: ["normal", "italic"],
  weight: ["400", "500", "600", "700"],
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f6f3ec",
};

function getSiteOrigin(): URL {
  const raw = getPublicSiteBaseUrl();
  try {
    return new URL(new URL(raw).origin);
  } catch {
    return new URL("http://localhost:3005");
  }
}

export const metadata: Metadata = {
  metadataBase: getSiteOrigin(),
  title: "Masjid As-Salman SMKN 2 Garut — Portal Donasi & Transparansi Pembangunan",
  description:
    "Portal resmi pengumpulan donasi, kalkulator wakaf material RAB, patungan kelas, dan laporan transparansi kas pembangunan Masjid As-Salman SMKN 2 Garut.",
  openGraph: {
    title: "Masjid As-Salman SMKN 2 Garut — Portal Donasi & Transparansi Pembangunan",
    description:
      "Salurkan infaq, wakaf material, dan pantau transparansi kas pembangunan Masjid As-Salman SMKN 2 Garut secara terbuka.",
    locale: "id_ID",
    type: "website",
    images: [
      {
        url: withBasePath("/images/as-salman-hero.jpg"),
        width: 1200,
        height: 630,
        alt: "Masjid As-Salman SMKN 2 Garut",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Masjid As-Salman SMKN 2 Garut — Portal Donasi & Transparansi Pembangunan",
    description:
      "Portal resmi pengumpulan donasi, kalkulator wakaf material RAB, dan laporan transparansi pembangunan Masjid As-Salman SMKN 2 Garut.",
    images: [withBasePath("/images/as-salman-hero.jpg")],
  },
  icons: {
    icon: withBasePath("/images/logo-smkn2-garut.png"),
    apple: withBasePath("/images/logo-smkn2-garut.png"),
  },
};

const themeInitScript = `
(function () {
  try {
    var saved = localStorage.getItem('assalman_theme');
    document.documentElement.setAttribute('data-theme', saved === 'dark' ? 'dark' : 'light');
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'light');
  }
})();
`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="id"
      data-theme="light"
      suppressHydrationWarning
      className={`${newsreader.variable} ${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}

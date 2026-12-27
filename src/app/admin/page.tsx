import type { Metadata } from "next";
import React from "react";
import { AdminApp } from "@/components/admin/AdminApp";

export const metadata: Metadata = {
  title: "Panel Panitia | Donasi Masjid As-Salman SMKN 2 Garut",
  description:
    "Ruang kerja panitia pembangunan Masjid As-Salman SMKN 2 Garut untuk verifikasi donasi, catatan belanja, tahap pembangunan, dan pengaturan kampanye.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminPage() {
  return <AdminApp />;
}

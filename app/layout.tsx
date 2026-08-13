import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "AbsensiAI — Sistem Absensi Face Recognition",
    template: "%s | AbsensiAI",
  },
  description:
    "Sistem absensi karyawan berbasis pengenalan wajah. Akurasi tinggi, real-time, dan mudah digunakan.",
  keywords: ["absensi", "face recognition", "HR", "karyawan"],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-[#0a0f1e] text-slate-100">
        {children}
      </body>
    </html>
  );
}

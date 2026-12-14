import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Badmin Mabar — Manajemen Mabar & Matchmaking Ganda Seimbang",
  description:
    "Platform manajemen komunitas bulutangkis, absensi sesi mabar, dan matchmaking ganda seimbang otomatis.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">
        <Navbar />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
          <div className="mx-auto max-w-6xl px-4">
            Badmin Mabar &bull; Sistem Matchmaking Ganda Bulutangkis Seimbang
          </div>
        </footer>
      </body>
    </html>
  );
}

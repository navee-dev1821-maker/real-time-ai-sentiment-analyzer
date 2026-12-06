import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "CS-B-G11 | Real-Time AI Sentiment Analyzer",
  description:
    "Production-quality Real-Time AI Sentiment Analyzer powered by Hugging Face Transformers, FastAPI, WebSockets, PostgreSQL & Three.js.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#050816] bg-cyber-grid text-slate-100 antialiased">
        <Navbar />
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</main>
      </body>
    </html>
  );
}

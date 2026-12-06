"use client";

import Link from "next/link";
import { useState } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  Cpu,
  Database,
  Globe,
  Radio,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { SentimentSphere3D } from "@/components/SentimentSphere3D";
import { SentimentBadge } from "@/components/SentimentBadge";
import { api } from "@/lib/api";
import type { SentimentResult } from "@/types/sentiment";

export default function HomePage() {
  const [quickText, setQuickText] = useState(
    "This real-time AI sentiment engine is blazingly fast and super accurate!"
  );
  const [result, setResult] = useState<SentimentResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleQuickAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickText.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.analyzeText(quickText, "home_quick_try");
      setResult(res);
    } catch (err) {
      setError(
        err instanceof Error
          ? `${err.message}. Ensure FastAPI backend is running on port 8000.`
          : "Failed to connect to FastAPI backend."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-12 pb-12">
      {/* Hero Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pt-4">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="lg:col-span-7 space-y-6"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-1 text-xs font-medium text-cyan-300">
            <Zap className="h-3.5 w-3.5" />
            Project CS-B-G11 • Transformer NLP + FastAPI + WebSockets
          </div>

          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
            Real-Time{" "}
            <span className="bg-gradient-to-r from-cyan-400 via-sky-300 to-violet-400 bg-clip-text text-transparent">
              AI Sentiment
            </span>{" "}
            & Emotion Intelligence
          </h1>

          <p className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
            Collect live text streams from authorized APIs, RSS feeds, and bulk CSV
            datasets. Classify sentiment, detect emotions, identify languages, and
            stream instant updates to a futuristic 3D glassmorphic dashboard.
          </p>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-cyan-500/25 hover:opacity-95 transition"
            >
              <Activity className="h-4 w-4" />
              Launch 3D Dashboard
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/live"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-5 py-3 text-sm font-semibold text-slate-200 hover:border-cyan-500/50 hover:text-cyan-300 transition"
            >
              <Radio className="h-4 w-4" />
              Stream Live Data
            </Link>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6 }}
          className="lg:col-span-5 glass-card rounded-3xl p-4 relative"
        >
          <div className="flex items-center justify-between px-2 pt-1 pb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
              3D Neural Sentiment Core
            </span>
            <span className="text-[11px] text-slate-400">Three.js WebGL</span>
          </div>
          <SentimentSphere3D
            positivePct={result?.predicted_sentiment === "Positive" ? 80 : 52}
            negativePct={result?.predicted_sentiment === "Negative" ? 80 : 18}
            neutralPct={result?.predicted_sentiment === "Neutral" ? 80 : 30}
            height={300}
          />
        </motion.div>
      </section>

      {/* Quick Try Live Analyzer */}
      <section className="glass-card rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-cyan-400" />
              Instant AI Sentiment Probe
            </h2>
            <p className="text-sm text-slate-400">
              Send text directly to the FastAPI Transformer NLP pipeline and broadcast via WebSocket.
            </p>
          </div>
          <Link
            href="/analyze"
            className="text-xs font-semibold text-cyan-400 hover:text-cyan-300"
          >
            Open Full Text Analyzer →
          </Link>
        </div>

        <form onSubmit={handleQuickAnalyze} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={quickText}
            onChange={(e) => setQuickText(e.target.value)}
            placeholder="Type or paste any sentence in any supported language..."
            className="flex-1 rounded-xl border border-slate-700/80 bg-slate-950/70 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-cyan-500 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50 transition"
          >
            {loading ? "Analyzing..." : "Analyze Now"}
          </button>
        </form>

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
            {error}
          </div>
        )}

        {result && (
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
            <div>
              <p className="text-xs text-slate-400 mb-1">Predicted Sentiment</p>
              <SentimentBadge sentiment={result.predicted_sentiment} />
            </div>
            <div>
              <p className="text-xs text-slate-400 mb-1">Confidence</p>
              <p className="text-lg font-bold text-white">{result.confidence_score}%</p>
            </div>
            <div>
              <p className="text-xs text-slate-400 mb-1">Detected Emotion</p>
              <p className="text-lg font-bold capitalize text-violet-300">{result.emotion}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400 mb-1">Language</p>
              <p className="text-lg font-bold uppercase text-cyan-300">
                {result.detected_language}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Architecture Highlights */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          {
            icon: Cpu,
            title: "Hugging Face NLP",
            desc: "Multilingual Transformer sentiment & emotion classification with confidence scores.",
          },
          {
            icon: Radio,
            title: "Authorized Live Streams",
            desc: "Real-time RSS, Hacker News API, and official YouTube, Reddit & X APIs.",
          },
          {
            icon: Database,
            title: "PostgreSQL & History",
            desc: "Persistent SQLAlchemy storage with search, filtering, and PDF report export.",
          },
          {
            icon: ShieldCheck,
            title: "Production Security",
            desc: "JWT authentication, rate limiting, Pydantic validation, and zero-scrape compliance.",
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.title} className="glass-card rounded-2xl p-5 space-y-3">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10 border border-cyan-500/25 text-cyan-300">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-white">{card.title}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{card.desc}</p>
            </div>
          );
        })}
      </section>

      <footer className="flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-slate-800/70 pt-6 text-xs text-slate-500">
        <span className="flex items-center gap-1.5">
          <Globe className="h-3.5 w-3.5 text-cyan-400" />
          CS-B-G11 • Real-Time AI Sentiment Analyzer • NAVEENKUMAR S
        </span>
        <span>Next.js • TypeScript • Three.js • FastAPI • Hugging Face • PostgreSQL</span>
      </footer>
    </div>
  );
}

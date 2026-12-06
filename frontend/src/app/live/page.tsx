"use client";

import { useState } from "react";
import { AlertTriangle, ExternalLink, Play, Radio } from "lucide-react";
import { SentimentBadge } from "@/components/SentimentBadge";
import { api } from "@/lib/api";
import type { LiveFetchResponse } from "@/types/sentiment";

type SourceType = "rss" | "hackernews" | "youtube" | "reddit" | "x" | "demo";

const PRESETS: Record<SourceType, { label: string; placeholder: string; defaultVal: string; note: string }> = {
  hackernews: {
    label: "Hacker News Public API (Live)",
    placeholder: "Search topic (e.g., AI, Python, OpenAI)",
    defaultVal: "AI",
    note: "Official public Hacker News Algolia API — real-time stories with zero scraping.",
  },
  rss: {
    label: "Public RSS Feed (Live)",
    placeholder: "https://feeds.bbci.co.uk/news/technology/rss.xml",
    defaultVal: "https://feeds.bbci.co.uk/news/technology/rss.xml",
    note: "Fetches live XML/RSS items directly with actual collection timestamps.",
  },
  youtube: {
    label: "YouTube Data API v3",
    placeholder: "YouTube Video ID (e.g., dQw4w9WgXcQ)",
    defaultVal: "dQw4w9WgXcQ",
    note: "Uses official YouTube Data API when YOUTUBE_API_KEY is configured; otherwise labeled DEMO.",
  },
  reddit: {
    label: "Reddit Official API",
    placeholder: "Subreddit name (e.g., technology)",
    defaultVal: "technology",
    note: "Uses official Reddit OAuth2 API when REDDIT_CLIENT_ID/SECRET are configured; otherwise labeled DEMO.",
  },
  x: {
    label: "X (Twitter) API v2",
    placeholder: "Search query (e.g., Artificial Intelligence)",
    defaultVal: "Artificial Intelligence",
    note: "Uses official X API v2 when X_BEARER_TOKEN is configured; otherwise labeled DEMO.",
  },
  demo: {
    label: "Explicit Demo Stream",
    placeholder: "demo",
    defaultVal: "demo",
    note: "Explicitly labeled sample data for offline testing.",
  },
};

export default function LiveDataPage() {
  const [sourceType, setSourceType] = useState<SourceType>("hackernews");
  const [queryOrUrl, setQueryOrUrl] = useState(PRESETS.hackernews.defaultVal);
  const [limit, setLimit] = useState(8);
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<LiveFetchResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSourceChange = (next: SourceType) => {
    setSourceType(next);
    setQueryOrUrl(PRESETS[next].defaultVal);
  };

  const handleFetch = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api.fetchLive(sourceType, queryOrUrl, limit);
      setResponse(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch live data.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-2">
          <Radio className="h-6 w-6 text-cyan-400" />
          Live Data Stream Collector
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Authorized APIs & public RSS feeds only. Demo fallback is always transparently labeled.
        </p>
      </div>

      <form onSubmit={handleFetch} className="glass-card rounded-2xl p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Authorized Data Source
            </label>
            <select
              value={sourceType}
              onChange={(e) => handleSourceChange(e.target.value as SourceType)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
            >
              {(Object.keys(PRESETS) as SourceType[]).map((key) => (
                <option key={key} value={key}>
                  {PRESETS[key].label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-1">
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Query / Feed URL / ID
            </label>
            <input
              type="text"
              required
              value={queryOrUrl}
              onChange={(e) => setQueryOrUrl(e.target.value)}
              placeholder={PRESETS[sourceType].placeholder}
              className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Max Items (1–50)
            </label>
            <input
              type="number"
              min={1}
              max={50}
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <p className="text-xs text-slate-400">{PRESETS[sourceType].note}</p>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50 transition"
          >
            <Play className="h-4 w-4" />
            {loading ? "Collecting & Analyzing..." : "Fetch & Analyze Live"}
          </button>
        </div>
      </form>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-300">
          {error}
        </div>
      )}

      {response && (
        <div className="space-y-4">
          <div
            className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${
              response.is_demo
                ? "border-amber-500/40 bg-amber-500/10 text-amber-200"
                : "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
            }`}
          >
            <div className="flex items-center gap-2 font-medium">
              {response.is_demo && <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />}
              <span>{response.status_message}</span>
            </div>
            <span className="text-[11px] opacity-80">
              Collected: {new Date(response.collected_at).toLocaleString()}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {response.results.map((item, idx) => (
              <div key={`${item.id ?? idx}`} className="glass-card rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <SentimentBadge sentiment={item.predicted_sentiment} isDemo={item.is_demo} />
                  <span className="text-xs text-slate-400">
                    {item.confidence_score}% • {item.emotion} • {item.detected_language.toUpperCase()}
                  </span>
                </div>
                <p className="text-sm text-slate-100 leading-relaxed">{item.original_text}</p>
                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                  <span>Author: {item.source_author || "Unknown"}</span>
                  {item.source_url && (
                    <a
                      href={item.source_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-cyan-400 hover:underline"
                    >
                      Source <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  RefreshCw,
  Smile,
  TrendingDown,
  TrendingUp,
  Wifi,
  WifiOff,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { SentimentSphere3D } from "@/components/SentimentSphere3D";
import { SentimentBadge } from "@/components/SentimentBadge";
import { useSentimentWebSocket } from "@/hooks/useSentimentWebSocket";
import { api } from "@/lib/api";
import type { DashboardSummary, SentimentResult } from "@/types/sentiment";

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [liveFeed, setLiveFeed] = useState<SentimentResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSummary = useCallback(async () => {
    try {
      const data = await api.getSummary();
      setSummary(data);
      setLiveFeed(data.recent_records);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load dashboard metrics."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const { status: wsStatus } = useSentimentWebSocket(
    useCallback(
      (item: SentimentResult) => {
        setLiveFeed((prev) => [item, ...prev].slice(0, 20));
        loadSummary();
      },
      [loadSummary]
    ),
    loadSummary
  );

  const chartData = useMemo(() => {
    return [...liveFeed]
      .reverse()
      .slice(-15)
      .map((item, idx) => ({
        index: `#${idx + 1}`,
        confidence: item.confidence_score,
        positive: item.sentiment_scores?.Positive ?? (item.predicted_sentiment === "Positive" ? item.confidence_score : 0),
        negative: item.sentiment_scores?.Negative ?? (item.predicted_sentiment === "Negative" ? item.confidence_score : 0),
      }));
  }, [liveFeed]);

  const emotionEntries = useMemo(() => {
    if (!summary) return [];
    return Object.entries(summary.emotion_distribution).sort((a, b) => b[1] - a[1]);
  }, [summary]);

  return (
    <div className="space-y-6 pb-10">
      {/* Header + Live Connection Status */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">
            AI Sentiment Command Center
          </h1>
          <p className="text-xs text-slate-400">
            Real-time WebSocket stream • Transformer NLP predictions • PostgreSQL analytics
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${
              wsStatus === "connected"
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                : wsStatus === "connecting"
                ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                : "border-rose-500/40 bg-rose-500/15 text-rose-300"
            }`}
          >
            {wsStatus === "connected" ? (
              <Wifi className="h-3.5 w-3.5" />
            ) : (
              <WifiOff className="h-3.5 w-3.5" />
            )}
            WebSocket: {wsStatus.toUpperCase()}
          </div>
          <button
            onClick={loadSummary}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-500/50 transition"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-300">
          {error} — Start the FastAPI server (`uvicorn app.main:app --reload`) to see live metrics.
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total Analyzed Messages</span>
            <Activity className="h-4 w-4 text-cyan-400" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-white">
            {loading ? "—" : summary?.total_analyzed ?? 0}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Avg Confidence: {summary?.average_confidence ?? 0}%
          </p>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Positive Sentiment</span>
            <TrendingUp className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-emerald-400">
            {loading ? "—" : `${summary?.positive_percentage ?? 0}%`}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            {summary?.positive_count ?? 0} messages
          </p>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Negative Sentiment</span>
            <TrendingDown className="h-4 w-4 text-rose-400" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-rose-400">
            {loading ? "—" : `${summary?.negative_percentage ?? 0}%`}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            {summary?.negative_count ?? 0} messages
          </p>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Neutral Sentiment</span>
            <Smile className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-sky-400">
            {loading ? "—" : `${summary?.neutral_percentage ?? 0}%`}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            {summary?.neutral_count ?? 0} messages
          </p>
        </div>
      </div>

      {/* 3D Core + Live Sentiment Graph */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 glass-card rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-white">3D Sentiment Core</h2>
            <p className="text-xs text-slate-400">
              Particle field dynamically reflects Positive / Negative / Neutral ratios
            </p>
          </div>
          <SentimentSphere3D
            positivePct={summary?.positive_percentage ?? 34}
            negativePct={summary?.negative_percentage ?? 33}
            neutralPct={summary?.neutral_percentage ?? 33}
            height={260}
          />
        </div>

        <div className="lg:col-span-8 glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-white">Live Sentiment Confidence Graph</h2>
              <p className="text-xs text-slate-400">
                Real-time Positive vs Negative signal across latest 15 events
              </p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="posGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="negGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="index" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#334155",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="positive"
                  stroke="#10b981"
                  fillOpacity={1}
                  fill="url(#posGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="negative"
                  stroke="#f43f5e"
                  fillOpacity={1}
                  fill="url(#negGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Emotion Distribution + Real-Time Activity Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 glass-card rounded-2xl p-5 space-y-4">
          <h2 className="text-sm font-bold text-white">Emotion Distribution</h2>
          {emotionEntries.length === 0 ? (
            <p className="text-xs text-slate-400">No emotion data yet. Analyze text or stream live data.</p>
          ) : (
            <div className="space-y-3">
              {emotionEntries.map(([emotion, count]) => {
                const total = summary?.total_analyzed || 1;
                const pct = Math.round((count / total) * 100);
                return (
                  <div key={emotion} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="capitalize text-slate-200 font-medium">{emotion}</span>
                      <span className="text-slate-400">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">Real-Time Activity Feed</h2>
            <span className="text-[11px] text-slate-400">Auto-updates via WebSocket</span>
          </div>
          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {liveFeed.length === 0 ? (
              <p className="text-xs text-slate-400">Waiting for incoming analyses...</p>
            ) : (
              liveFeed.map((item, idx) => (
                <div
                  key={`${item.id ?? idx}-${item.analysis_timestamp}`}
                  className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-3 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <SentimentBadge sentiment={item.predicted_sentiment} isDemo={item.is_demo} />
                    <span className="text-[11px] text-slate-400">
                      {item.confidence_score}% • {item.emotion} • {item.source}
                    </span>
                  </div>
                  <p className="text-xs text-slate-200 line-clamp-2">{item.original_text}</p>
                  <p className="text-[10px] text-slate-500">
                    Analyzed: {new Date(item.analysis_timestamp).toLocaleString()}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

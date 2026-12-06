"use client";

import { useEffect, useState } from "react";
import { BarChart3, FileDown } from "lucide-react";
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip as ChartTooltip,
} from "chart.js";
import { Bar, Doughnut } from "react-chartjs-2";
import { api } from "@/lib/api";
import type { DashboardSummary } from "@/types/sentiment";

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, ChartTooltip, Legend);

export default function AnalyticsPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getSummary()
      .then(setSummary)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load analytics."));
  }, []);

  const doughnutData = {
    labels: ["Positive", "Negative", "Neutral"],
    datasets: [
      {
        data: [
          summary?.positive_count ?? 0,
          summary?.negative_count ?? 0,
          summary?.neutral_count ?? 0,
        ],
        backgroundColor: ["rgba(16, 185, 129, 0.8)", "rgba(244, 63, 94, 0.8)", "rgba(56, 189, 248, 0.8)"],
        borderColor: ["#10b981", "#f43f5e", "#38bdf8"],
        borderWidth: 1,
      },
    ],
  };

  const emotionLabels = Object.keys(summary?.emotion_distribution ?? {});
  const emotionValues = Object.values(summary?.emotion_distribution ?? {});

  const barData = {
    labels: emotionLabels.length ? emotionLabels : ["neutral"],
    datasets: [
      {
        label: "Emotion Count",
        data: emotionValues.length ? emotionValues : [0],
        backgroundColor: "rgba(168, 85, 247, 0.65)",
        borderColor: "#a855f7",
        borderWidth: 1,
        borderRadius: 6,
      },
    ],
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-cyan-400" />
            Analytics & PDF Reports
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Interactive Chart.js distributions and downloadable ReportLab PDF analytics summary.
          </p>
        </div>

        <a
          href={api.getPdfReportUrl()}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 px-5 py-2.5 text-xs font-semibold text-white hover:opacity-95 transition"
        >
          <FileDown className="h-4 w-4" />
          Download PDF Report
        </a>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card rounded-2xl p-6 space-y-4">
          <h2 className="text-sm font-bold text-white">Sentiment Breakdown (Chart.js)</h2>
          <div className="mx-auto max-w-xs">
            <Doughnut
              data={doughnutData}
              options={{
                plugins: { legend: { labels: { color: "#cbd5e1" } } },
              }}
            />
          </div>
        </div>

        <div className="glass-card rounded-2xl p-6 space-y-4">
          <h2 className="text-sm font-bold text-white">Emotion Distribution (Chart.js)</h2>
          <Bar
            data={barData}
            options={{
              plugins: { legend: { labels: { color: "#cbd5e1" } } },
              scales: {
                x: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(148,163,184,0.1)" } },
                y: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(148,163,184,0.1)" } },
              },
            }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass-card rounded-2xl p-6 space-y-3">
          <h2 className="text-sm font-bold text-white">Detected Languages</h2>
          <div className="flex flex-wrap gap-2">
            {Object.entries(summary?.language_distribution ?? {}).map(([lang, count]) => (
              <span
                key={lang}
                className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 uppercase"
              >
                {lang}: {count}
              </span>
            ))}
          </div>
        </div>

        <div className="glass-card rounded-2xl p-6 space-y-3">
          <h2 className="text-sm font-bold text-white">Data Sources</h2>
          <div className="flex flex-wrap gap-2">
            {Object.entries(summary?.source_distribution ?? {}).map(([src, count]) => (
              <span
                key={src}
                className="rounded-xl border border-violet-500/30 bg-violet-500/10 px-3 py-1.5 text-xs font-semibold text-violet-300"
              >
                {src}: {count}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

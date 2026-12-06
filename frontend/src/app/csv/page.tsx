"use client";

import { useState } from "react";
import { Download, FileSpreadsheet, UploadCloud } from "lucide-react";
import { SentimentBadge } from "@/components/SentimentBadge";
import { api } from "@/lib/api";
import type { CSVUploadResponse } from "@/types/sentiment";

export default function BulkCSVPage() {
  const [file, setFile] = useState<File | null>(null);
  const [textColumn, setTextColumn] = useState("text");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CSVUploadResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const downloadSampleCSV = () => {
    const csvContent = [
      "text,author",
      '"I absolutely love the new AI features in this release!",alice',
      '"The checkout page threw a 500 error twice today.",bob',
      '"Meeting notes uploaded to the shared drive.",charlie',
      '"Fantastic performance improvements and clean dark UI!",diana',
    ].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sample_sentiment_dataset.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.analyzeCSV(file, textColumn);
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "CSV upload failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-2">
            <FileSpreadsheet className="h-6 w-6 text-cyan-400" />
            Bulk CSV Sentiment Analysis
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Upload CSV datasets (up to 250 rows per batch) for automated NLP classification and database persistence.
          </p>
        </div>
        <button
          type="button"
          onClick={downloadSampleCSV}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-4 py-2 text-xs font-semibold text-cyan-300 hover:border-cyan-500/50 transition"
        >
          <Download className="h-4 w-4" />
          Download Sample CSV
        </button>
      </div>

      <form onSubmit={handleUpload} className="glass-card rounded-2xl p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Select CSV File
            </label>
            <input
              type="file"
              accept=".csv"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="w-full rounded-xl border border-dashed border-slate-600 bg-slate-950/60 px-4 py-3 text-xs text-slate-300 file:mr-4 file:rounded-lg file:border-0 file:bg-cyan-500/20 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-cyan-300"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Text Column Name
            </label>
            <input
              type="text"
              value={textColumn}
              onChange={(e) => setTextColumn(e.target.value)}
              placeholder="text"
              className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={!file || loading}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 px-6 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50 transition"
        >
          <UploadCloud className="h-4 w-4" />
          {loading ? "Processing CSV..." : "Upload & Analyze Batch"}
        </button>

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
            {error}
          </div>
        )}
      </form>

      {result && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="glass-card rounded-2xl p-4">
              <p className="text-xs text-slate-400">Processed Rows</p>
              <p className="text-2xl font-bold text-white">{result.processed_rows}</p>
            </div>
            <div className="glass-card rounded-2xl p-4">
              <p className="text-xs text-slate-400">Positive</p>
              <p className="text-2xl font-bold text-emerald-400">{result.summary.Positive ?? 0}</p>
            </div>
            <div className="glass-card rounded-2xl p-4">
              <p className="text-xs text-slate-400">Negative</p>
              <p className="text-2xl font-bold text-rose-400">{result.summary.Negative ?? 0}</p>
            </div>
            <div className="glass-card rounded-2xl p-4">
              <p className="text-xs text-slate-400">Neutral</p>
              <p className="text-2xl font-bold text-sky-400">{result.summary.Neutral ?? 0}</p>
            </div>
          </div>

          <div className="glass-card rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/90 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Text</th>
                    <th className="px-4 py-3">Sentiment</th>
                    <th className="px-4 py-3">Confidence</th>
                    <th className="px-4 py-3">Emotion</th>
                    <th className="px-4 py-3">Lang</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {result.results.map((r, i) => (
                    <tr key={`${r.id ?? i}`} className="hover:bg-slate-900/40">
                      <td className="px-4 py-3 max-w-md text-slate-200">{r.original_text}</td>
                      <td className="px-4 py-3">
                        <SentimentBadge sentiment={r.predicted_sentiment} />
                      </td>
                      <td className="px-4 py-3 text-slate-300">{r.confidence_score}%</td>
                      <td className="px-4 py-3 capitalize text-violet-300">{r.emotion}</td>
                      <td className="px-4 py-3 uppercase text-cyan-300">{r.detected_language}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, History, Search, Trash2 } from "lucide-react";
import { SentimentBadge } from "@/components/SentimentBadge";
import { api } from "@/lib/api";
import {
  downloadStructuredDatasetCSV,
  downloadStructuredDatasetJSON,
} from "@/lib/datasetCollector";
import type { SentimentResult } from "@/types/sentiment";

export default function HistoryPage() {
  const [items, setItems] = useState<SentimentResult[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [sentiment, setSentiment] = useState("All");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getHistory({
        page,
        page_size: 15,
        sentiment,
        search: search.trim() || undefined,
      });
      setItems(res.items);
      setTotal(res.total);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [page, sentiment, search]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleDelete = async (id?: number) => {
    if (!id) return;
    await api.deleteHistoryItem(id);
    loadHistory();
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-2">
            <History className="h-6 w-6 text-cyan-400" />
            Analysis History
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Searchable &amp; filterable audit trail ({total} total records).
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => downloadStructuredDatasetCSV()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/70 px-3.5 py-2 text-xs font-semibold text-cyan-300 hover:border-cyan-500/50 transition"
          >
            <Download className="h-3.5 w-3.5" />
            Export Dataset CSV
          </button>
          <button
            type="button"
            onClick={() => downloadStructuredDatasetJSON()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/70 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-500/50 transition"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </button>
        </div>
      </div>

      <div className="glass-card rounded-2xl p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search analyzed text..."
            className="w-full rounded-xl border border-slate-700 bg-slate-950/75 pl-10 pr-4 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
          />
        </div>
        <select
          value={sentiment}
          onChange={(e) => {
            setPage(1);
            setSentiment(e.target.value);
          }}
          className="rounded-xl border border-slate-700 bg-slate-950/75 px-4 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
        >
          <option value="All">All Sentiments</option>
          <option value="Positive">Positive</option>
          <option value="Negative">Negative</option>
          <option value="Neutral">Neutral</option>
        </select>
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
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    Loading records...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    No records found.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-900/40">
                    <td className="px-4 py-3 max-w-md text-slate-200">{item.original_text}</td>
                    <td className="px-4 py-3">
                      <SentimentBadge sentiment={item.predicted_sentiment} isDemo={item.is_demo} />
                    </td>
                    <td className="px-4 py-3 text-slate-300">{item.confidence_score}%</td>
                    <td className="px-4 py-3 capitalize text-violet-300">{item.emotion}</td>
                    <td className="px-4 py-3 text-slate-400">{item.source}</td>
                    <td className="px-4 py-3 text-slate-400">
                      {new Date(item.analysis_timestamp).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400 transition"
                        title="Delete record"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>Page {page}</span>
        <div className="flex gap-2">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-lg border border-slate-700 px-3 py-1.5 disabled:opacity-40"
          >
            Previous
          </button>
          <button
            disabled={page * 15 >= total}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-lg border border-slate-700 px-3 py-1.5 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}

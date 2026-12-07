"use client";

import { useState } from "react";
import { Globe, Sparkles } from "lucide-react";
import { SentimentBadge } from "@/components/SentimentBadge";
import { api } from "@/lib/api";
import type { SentimentResult } from "@/types/sentiment";

const SAMPLE_TEXTS = [
  {
    label: "English (Joy)",
    text: "The product launch exceeded every expectation! Customers are thrilled with the speed.",
  },
  {
    label: "English (Anger)",
    text: "Don't mistake my silence for weakness. When my anger speaks, everything changes!",
  },
  {
    label: "Tamil / Tanglish",
    text: "இந்த செயலி மிகவும் அருமை! Romba nalla irukku machan, semma!",
  },
  {
    label: "Telugu / Tenglish",
    text: "ఈ యాప్ చాలా బాగుంది! Chala bagundi bro, masth keka!",
  },
  {
    label: "Malayalam / Manglish",
    text: "ഈ ആപ്പ് വളരെ നല്ലതാണ്! Valare adipoli app aanu, nannayi!",
  },
  {
    label: "Kannada / Kanglish",
    text: "ಈ ಆ್ಯಪ್ ತುಂಬಾ ಚೆನ್ನಾಗಿದೆ! Tumba chennagide guru, sakkath kushi!",
  },
];

export default function TextAnalyzePage() {
  const [text, setText] = useState(SAMPLE_TEXTS[0].text);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SentimentResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.analyzeText(text, "text_analyzer_page");
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-2">
          <Sparkles className="h-6 w-6 text-cyan-400" />
          Multilingual Text Sentiment Analyzer
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Supports English, Tamil (Script &amp; Tanglish), Telugu (Script &amp; Tenglish), Malayalam (Script &amp; Manglish), and Kannada (Script &amp; Kanglish).
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleAnalyze} className="lg:col-span-7 glass-card rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap gap-2">
            {SAMPLE_TEXTS.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => setText(sample.text)}
                className="rounded-lg border border-slate-700/80 bg-slate-900/70 px-2.5 py-1 text-[11px] text-slate-300 hover:border-cyan-500/50 hover:text-cyan-300 transition"
              >
                {sample.label}
              </button>
            ))}
          </div>

          <textarea
            rows={6}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Enter text in English, Tamil/Tanglish, Telugu/Tenglish, Malayalam/Manglish, or Kannada/Kanglish..."
            className="w-full rounded-xl border border-slate-700 bg-slate-950/75 p-4 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
          />

          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500">{text.length} / 5000 characters</span>
            <button
              type="submit"
              disabled={loading || !text.trim()}
              className="rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 px-6 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50 transition"
            >
              {loading ? "Running NLP Model..." : "Analyze Sentiment"}
            </button>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
              {error}
            </div>
          )}
        </form>

        <div className="lg:col-span-5 glass-card rounded-2xl p-6 space-y-5">
          <h2 className="text-sm font-bold text-white">Prediction Breakdown</h2>
          {!result ? (
            <p className="text-xs text-slate-400">
              Submit text on the left to inspect sentiment probabilities, emotion scores, and detected language.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <SentimentBadge sentiment={result.predicted_sentiment} />
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-300 uppercase">
                  <Globe className="h-3.5 w-3.5" /> {result.detected_language}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
                  <p className="text-[11px] text-slate-400">Confidence</p>
                  <p className="text-xl font-bold text-white">{result.confidence_score}%</p>
                </div>
                <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
                  <p className="text-[11px] text-slate-400">Primary Emotion</p>
                  <p className="text-xl font-bold capitalize text-violet-300">{result.emotion}</p>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-300">Sentiment Class Probabilities</p>
                {Object.entries(result.sentiment_scores).map(([label, score]) => (
                  <div key={label} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-300">{label}</span>
                      <span className="text-slate-400">{score}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-cyan-400 rounded-full"
                        style={{ width: `${Math.min(100, score)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-300">Emotion Signals</p>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(result.emotion_scores).map(([emo, score]) => (
                    <span
                      key={emo}
                      className="rounded-lg border border-slate-700 bg-slate-900/80 px-2.5 py-1 text-[11px] text-slate-200 capitalize"
                    >
                      {emo}: {score}%
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

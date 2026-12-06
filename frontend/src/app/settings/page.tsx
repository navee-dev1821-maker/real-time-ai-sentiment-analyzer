"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Cpu, Database, Radio, Settings, XCircle } from "lucide-react";
import { api } from "@/lib/api";
import type { SystemStatus } from "@/types/sentiment";

export default function SettingsPage() {
  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getSystemStatus()
      .then(setStatus)
      .catch((err) => setError(err instanceof Error ? err.message : "Backend unreachable."));
  }, []);

  return (
    <div className="space-y-6 pb-10">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-2">
          <Settings className="h-6 w-6 text-cyan-400" />
          System & API Configuration Status
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Live diagnostics for Hugging Face AI Engine, PostgreSQL Database, and Authorized Platform APIs.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-300">
          {error}
        </div>
      )}

      {status && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass-card rounded-2xl p-6 space-y-3">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Cpu className="h-4 w-4 text-cyan-400" /> AI / NLP Engine
            </h2>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Inference Mode</span>
                <span className="font-semibold text-cyan-300">{status.ai_engine.mode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Sentiment Model</span>
                <span className="text-slate-200 truncate max-w-[240px]">
                  {status.ai_engine.sentiment_model}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Emotion Model</span>
                <span className="text-slate-200 truncate max-w-[240px]">
                  {status.ai_engine.emotion_model}
                </span>
              </div>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-6 space-y-3">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Database className="h-4 w-4 text-violet-400" /> Database & WebSockets
            </h2>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Database Engine</span>
                <span className="uppercase font-semibold text-white">{status.database.type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Connection Health</span>
                <span className={status.database.connected ? "text-emerald-400" : "text-rose-400"}>
                  {status.database.connected ? "Connected" : "Disconnected"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Active WebSocket Clients</span>
                <span className="text-cyan-300 font-semibold">{status.websocket_clients}</span>
              </div>
            </div>
          </div>

          <div className="md:col-span-2 glass-card rounded-2xl p-6 space-y-4">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Radio className="h-4 w-4 text-emerald-400" /> Authorized Live Data Sources
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {Object.entries(status.live_sources).map(([name, info]) => (
                <div
                  key={name}
                  className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-white">{name}</span>
                    {info.configured ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <XCircle className="h-4 w-4 text-amber-400" />
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400">{info.mode}</p>
                  <p className="text-[10px] font-medium text-slate-300">
                    {info.configured ? "Ready (Live)" : "API Key Not Set (Demo Fallback)"}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

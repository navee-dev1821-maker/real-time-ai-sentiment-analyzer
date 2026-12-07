import type {
  CSVUploadResponse,
  DashboardSummary,
  HistoryResponse,
  LiveFetchResponse,
  SentimentResult,
  SystemStatus,
  UserProfile,
} from "@/types/sentiment";
import {
  analyzeCSVClientSide,
  analyzeTextClientSide,
  deleteLocalRecord,
  fetchLiveClientSide,
  getLocalHistory,
  getLocalSummary,
  getLocalSystemStatus,
  localAuth,
} from "@/lib/clientFallback";
import {
  buildStructuredEntry,
  getStructuredDataset,
  upsertStructuredEntry,
  type StructuredDatasetEntry,
} from "@/lib/datasetCollector";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

export const WS_BASE_URL =
  process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000/ws/sentiment";

function getAuthHeaders(): HeadersInit {
  if (typeof window === "undefined") return {};
  const token = localStorage.getItem("cs_b_g11_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...getAuthHeaders(),
      ...(options.headers || {}),
    },
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      detail = err.detail || detail;
    } catch {
      // ignore json parse error
    }
    throw new Error(detail);
  }

  return res.json();
}

async function withFallback<T>(fn: () => Promise<T>, fallback: () => T | Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    // Fall back to client-side mode when FastAPI backend is unreachable (e.g., GitHub Pages)
    if (err instanceof TypeError) {
      return await fallback();
    }
    throw err;
  }
}

export const api = {
  analyzeText: async (text: string, source = "manual_input") => {
    const res = await withFallback(
      () =>
        request<SentimentResult>("/analyze/text", {
          method: "POST",
          body: JSON.stringify({ text, source }),
        }),
      () => analyzeTextClientSide(text, source)
    );
    const entry = buildStructuredEntry(res, false);
    upsertStructuredEntry(entry);
    return res;
  },

  analyzeCSV: (file: File, textColumn = "text") => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("text_column", textColumn);
    return withFallback(
      () =>
        request<CSVUploadResponse>("/analyze/csv", {
          method: "POST",
          body: formData,
        }),
      () => analyzeCSVClientSide(file, textColumn)
    );
  },

  fetchLive: (
    source_type: "rss" | "hackernews" | "youtube" | "reddit" | "x" | "demo",
    query_or_url: string,
    limit = 10
  ) =>
    withFallback(
      () =>
        request<LiveFetchResponse>("/analyze/live", {
          method: "POST",
          body: JSON.stringify({ source_type, query_or_url, limit }),
        }),
      () => fetchLiveClientSide(source_type, query_or_url, limit)
    ),

  getSummary: () =>
    withFallback(
      () => request<DashboardSummary>("/analytics/summary"),
      () => getLocalSummary()
    ),

  getHistory: (params: {
    page?: number;
    page_size?: number;
    sentiment?: string;
    source?: string;
    language?: string;
    search?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params.page) qs.set("page", String(params.page));
    if (params.page_size) qs.set("page_size", String(params.page_size));
    if (params.sentiment && params.sentiment !== "All") qs.set("sentiment", params.sentiment);
    if (params.source && params.source !== "All") qs.set("source", params.source);
    if (params.language && params.language !== "All") qs.set("language", params.language);
    if (params.search) qs.set("search", params.search);
    return withFallback(
      () => request<HistoryResponse>(`/history?${qs.toString()}`),
      () => getLocalHistory(params)
    );
  },

  deleteHistoryItem: (id: number) =>
    withFallback(
      () => request<{ status: string; id: number }>(`/history/${id}`, { method: "DELETE" }),
      () => {
        deleteLocalRecord(id);
        return { status: "deleted", id };
      }
    ),

  getSystemStatus: () =>
    withFallback(
      () => request<SystemStatus>("/settings/status"),
      () => getLocalSystemStatus()
    ),

  register: (full_name: string, email: string, password: string) =>
    withFallback(
      () =>
        request<{ access_token: string; user: UserProfile }>("/auth/register", {
          method: "POST",
          body: JSON.stringify({ full_name, email, password }),
        }),
      () => localAuth("register", email, full_name)
    ),

  login: (email: string, password: string) =>
    withFallback(
      () =>
        request<{ access_token: string; user: UserProfile }>("/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        }),
      () => localAuth("login", email)
    ),

  getMe: () => request<UserProfile>("/auth/me"),

  collectDatasetEntry: (entry: StructuredDatasetEntry) => {
    upsertStructuredEntry(entry);
    return withFallback(
      () =>
        request<StructuredDatasetEntry>("/dataset/collect", {
          method: "POST",
          body: JSON.stringify(entry),
        }),
      () => entry
    );
  },

  getDatasetRecords: () =>
    withFallback(
      () => request<StructuredDatasetEntry[]>("/dataset/records"),
      () => getStructuredDataset()
    ),

  getPdfReportUrl: () => `${API_BASE_URL}/reports/pdf`,
  getDatasetCsvUrl: () => `${API_BASE_URL}/dataset/export/csv`,
};

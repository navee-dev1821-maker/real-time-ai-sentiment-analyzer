import type {
  CSVUploadResponse,
  DashboardSummary,
  HistoryResponse,
  LiveFetchResponse,
  SentimentLabel,
  SentimentResult,
  SystemStatus,
  UserProfile,
} from "@/types/sentiment";

const STORAGE_KEY = "cs_b_g11_local_records_v1";
const USERS_KEY = "cs_b_g11_local_users_v1";

const POSITIVE_WORDS = new Set([
  "good", "great", "excellent", "amazing", "awesome", "love", "loved", "loving",
  "happy", "joy", "fantastic", "wonderful", "best", "brilliant", "success", "win",
  "excited", "helpful", "fast", "clean", "impressive", "positive", "enjoy", "enjoyed",
  "blazing", "accurate", "smooth", "perfect", "super", "nice", "thrilled", "outstanding",
  "encanta", "bien", "genial", "superbe", "toll", "wunderbar",
]);

const NEGATIVE_WORDS = new Set([
  "bad", "terrible", "awful", "hate", "hated", "worst", "poor", "broken", "fail",
  "failed", "failure", "sad", "angry", "disappointed", "slow", "bug", "bugs", "crash",
  "crashed", "horrible", "error", "errors", "negative", "useless", "frustrating",
  "unresolved", "issue", "issues", "problem", "latency", "spike", "spikes", "annoying",
  "malo", "terrible", "schlecht",
]);

const NEGATIONS = new Set(["not", "no", "never", "neither", "isnt", "isn't", "dont", "don't", "cant", "can't", "won't"]);
const INTENSIFIERS = new Set(["very", "extremely", "super", "really", "absolutely", "blazingly", "incredibly", "so"]);

function detectLanguageClient(text: string): string {
  if (/[\u0900-\u097F]/.test(text)) return "hi";
  if (/[\u0600-\u06FF]/.test(text)) return "ar";
  if (/[\u4E00-\u9FFF]/.test(text)) return "zh";
  const lower = text.toLowerCase();
  if (/\b(el|la|los|las|que|encanta|muy|bien|hola)\b/.test(lower)) return "es";
  if (/\b(le|la|les|est|très|bonjour|merci)\b/.test(lower)) return "fr";
  if (/\b(der|die|das|und|ist|sehr|gut)\b/.test(lower)) return "de";
  return "en";
}

export function analyzeTextClientSide(
  text: string,
  source = "client_fallback",
  opts?: { author?: string | null; url?: string | null; isDemo?: boolean }
): SentimentResult {
  const cleaned = text.replace(/https?:\/\/\S+/g, "").replace(/\s+/g, " ").trim() || text.trim();
  const tokens = cleaned.toLowerCase().match(/[\p{L}\p{N}']+/gu) || [];

  let posScore = 0;
  let negScore = 0;

  for (let i = 0; i < tokens.length; i++) {
    const word = tokens[i];
    const prev = i > 0 ? tokens[i - 1] : "";
    const prev2 = i > 1 ? tokens[i - 2] : "";
    const negated = NEGATIONS.has(prev) || NEGATIONS.has(prev2);
    const boosted = INTENSIFIERS.has(prev) ? 1.5 : 1.0;

    if (POSITIVE_WORDS.has(word)) {
      if (negated) negScore += 1.2 * boosted;
      else posScore += 1.0 * boosted;
    } else if (NEGATIVE_WORDS.has(word)) {
      if (negated) posScore += 0.9 * boosted;
      else negScore += 1.0 * boosted;
    }
  }

  let predicted_sentiment: SentimentLabel = "Neutral";
  let confidence_score = 74.5;
  let sentiment_scores: Record<string, number> = { Neutral: 74.5, Positive: 13.5, Negative: 12.0 };
  let emotion = "neutral";
  let emotion_scores: Record<string, number> = { neutral: 74.5, surprise: 14.0, joy: 11.5 };

  if (posScore > negScore) {
    predicted_sentiment = "Positive";
    confidence_score = Math.min(97.5, Math.round((70 + posScore * 9.5) * 100) / 100);
    const rem = Math.round((100 - confidence_score) * 100) / 100;
    sentiment_scores = {
      Positive: confidence_score,
      Neutral: Math.round(rem * 0.72 * 100) / 100,
      Negative: Math.round(rem * 0.28 * 100) / 100,
    };
    emotion = tokens.some((t) => ["wow", "amazing", "incredible", "unexpected"].includes(t))
      ? "surprise"
      : "joy";
    emotion_scores = {
      [emotion]: confidence_score,
      neutral: Math.round(rem * 0.7 * 100) / 100,
      surprise: emotion === "joy" ? Math.round(rem * 0.3 * 100) / 100 : Math.round(rem * 0.2 * 100) / 100,
    };
  } else if (negScore > posScore) {
    predicted_sentiment = "Negative";
    confidence_score = Math.min(97.5, Math.round((70 + negScore * 9.5) * 100) / 100);
    const rem = Math.round((100 - confidence_score) * 100) / 100;
    sentiment_scores = {
      Negative: confidence_score,
      Neutral: Math.round(rem * 0.72 * 100) / 100,
      Positive: Math.round(rem * 0.28 * 100) / 100,
    };
    emotion = tokens.some((t) => ["hate", "angry", "furious", "frustrating", "terrible"].includes(t))
      ? "anger"
      : "sadness";
    emotion_scores = {
      [emotion]: confidence_score,
      neutral: Math.round(rem * 0.65 * 100) / 100,
      fear: Math.round(rem * 0.35 * 100) / 100,
    };
  }

  const nowIso = new Date().toISOString();
  const record: SentimentResult = {
    id: Date.now() + Math.floor(Math.random() * 1000),
    original_text: text,
    cleaned_text: cleaned,
    predicted_sentiment,
    confidence_score,
    emotion,
    emotion_scores,
    sentiment_scores,
    detected_language: detectLanguageClient(cleaned),
    source,
    source_author: opts?.author ?? null,
    source_url: opts?.url ?? null,
    is_demo: opts?.isDemo ?? false,
    collected_at: nowIso,
    analysis_timestamp: nowIso,
  };

  saveLocalRecord(record);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("cs_b_g11_local_sentiment", { detail: record }));
  }
  return record;
}

function getLocalRecords(): SentimentResult[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as SentimentResult[];
  } catch {
    // ignore storage errors
  }
  return [];
}

function saveLocalRecord(record: SentimentResult) {
  if (typeof window === "undefined") return;
  try {
    const existing = getLocalRecords();
    const updated = [record, ...existing].slice(0, 300);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage quota errors
  }
}

export function getLocalSummary(): DashboardSummary {
  const records = getLocalRecords();
  const total = records.length;
  const pos = records.filter((r) => r.predicted_sentiment === "Positive").length;
  const neg = records.filter((r) => r.predicted_sentiment === "Negative").length;
  const neu = records.filter((r) => r.predicted_sentiment === "Neutral").length;
  const avgConf = total
    ? Math.round((records.reduce((s, r) => s + r.confidence_score, 0) / total) * 100) / 100
    : 0;

  const emotion_distribution: Record<string, number> = {};
  const language_distribution: Record<string, number> = {};
  const source_distribution: Record<string, number> = {};

  for (const r of records) {
    emotion_distribution[r.emotion] = (emotion_distribution[r.emotion] || 0) + 1;
    language_distribution[r.detected_language] =
      (language_distribution[r.detected_language] || 0) + 1;
    source_distribution[r.source] = (source_distribution[r.source] || 0) + 1;
  }

  return {
    total_analyzed: total,
    positive_count: pos,
    negative_count: neg,
    neutral_count: neu,
    positive_percentage: total ? Math.round((pos / total) * 1000) / 10 : 0,
    negative_percentage: total ? Math.round((neg / total) * 1000) / 10 : 0,
    neutral_percentage: total ? Math.round((neu / total) * 1000) / 10 : 0,
    average_confidence: avgConf,
    emotion_distribution,
    language_distribution,
    source_distribution,
    recent_records: records.slice(0, 15),
  };
}

export function getLocalHistory(params: {
  page?: number;
  page_size?: number;
  sentiment?: string;
  source?: string;
  language?: string;
  search?: string;
}): HistoryResponse {
  let items = getLocalRecords();
  if (params.sentiment && params.sentiment !== "All") {
    items = items.filter((r) => r.predicted_sentiment === params.sentiment);
  }
  if (params.source && params.source !== "All") {
    items = items.filter((r) => r.source === params.source);
  }
  if (params.language && params.language !== "All") {
    items = items.filter((r) => r.detected_language === params.language);
  }
  if (params.search) {
    const q = params.search.toLowerCase();
    items = items.filter((r) => r.original_text.toLowerCase().includes(q));
  }
  const page = params.page || 1;
  const pageSize = params.page_size || 15;
  const start = (page - 1) * pageSize;
  return {
    total: items.length,
    page,
    page_size: pageSize,
    items: items.slice(start, start + pageSize),
  };
}

export function deleteLocalRecord(id: number) {
  if (typeof window === "undefined") return;
  const remaining = getLocalRecords().filter((r) => r.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(remaining));
}

export async function analyzeCSVClientSide(
  file: File,
  textColumn = "text"
): Promise<CSVUploadResponse> {
  const raw = await file.text();
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    throw new Error("CSV file must contain a header row and at least one data row.");
  }

  const parseRow = (line: string): string[] => {
    const out: string[] = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === "," && !inQuotes) {
        out.push(cur.trim());
        cur = "";
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const headers = parseRow(lines[0]);
  let colIdx = headers.findIndex((h) => h.toLowerCase() === textColumn.toLowerCase());
  if (colIdx === -1) colIdx = 0;
  const authorIdx = headers.findIndex((h) => ["author", "user"].includes(h.toLowerCase()));

  const results: SentimentResult[] = [];
  const summary: Record<string, number> = { Positive: 0, Negative: 0, Neutral: 0 };
  let failed = 0;

  for (const line of lines.slice(1, 251)) {
    const cols = parseRow(line);
    const textVal = (cols[colIdx] || "").trim();
    if (!textVal) {
      failed++;
      continue;
    }
    const res = analyzeTextClientSide(textVal, "csv_upload_client", {
      author: authorIdx >= 0 ? cols[authorIdx] || null : null,
    });
    summary[res.predicted_sentiment]++;
    results.push(res);
  }

  return {
    filename: file.name,
    total_rows: lines.length - 1,
    processed_rows: results.length,
    failed_rows: failed,
    summary,
    results,
  };
}

export async function fetchLiveClientSide(
  sourceType: "rss" | "hackernews" | "youtube" | "reddit" | "x" | "demo",
  queryOrUrl: string,
  limit = 10
): Promise<LiveFetchResponse> {
  const nowIso = new Date().toISOString();

  if (sourceType === "hackernews") {
    const url = `https://hn.algolia.com/api/v1/search_by_date?query=${encodeURIComponent(
      queryOrUrl
    )}&tags=story&hitsPerPage=${limit}`;
    const resp = await fetch(url);
    if (resp.ok) {
      const data = await resp.json();
      const hits = (data.hits || []) as Array<{
        title?: string;
        author?: string;
        url?: string;
        objectID?: string;
      }>;
      const results = hits
        .filter((h) => (h.title || "").trim().length > 0)
        .slice(0, limit)
        .map((h) =>
          analyzeTextClientSide(h.title!.trim(), "live_hackernews", {
            author: h.author || "hn_user",
            url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
            isDemo: false,
          })
        );
      return {
        source_type: "hackernews",
        is_demo: false,
        status_message: `LIVE PUBLIC API (Hacker News): Fetched ${results.length} stories directly in browser.`,
        fetched_count: results.length,
        collected_at: nowIso,
        results,
      };
    }
  }

  const demoSamples = [
    "The new open-source AI release dramatically improved inference speed and developer productivity.",
    "Customers reported intermittent latency spikes during peak traffic hours today.",
    "Quarterly engineering review scheduled for Friday morning with infrastructure team.",
    "I love how clean and responsive the new real-time analytics dashboard feels!",
  ];

  const results = demoSamples.slice(0, limit).map((txt, idx) =>
    analyzeTextClientSide(txt, `demo_${sourceType}`, {
      author: `demo_user_${idx + 1}`,
      isDemo: true,
    })
  );

  return {
    source_type: sourceType,
    is_demo: true,
    status_message: `DEMO DATA (FastAPI backend offline on static GitHub Pages; ${sourceType.toUpperCase()} requires backend API).`,
    fetched_count: results.length,
    collected_at: nowIso,
    results,
  };
}

export function getLocalSystemStatus(): SystemStatus {
  return {
    project_code: "CS-B-G11",
    environment: "static_github_pages_fallback",
    database: {
      type: "browser_localstorage",
      connected: true,
    },
    ai_engine: {
      transformer_enabled: false,
      models_loaded: false,
      sentiment_model: "client-side-lexicon-negation-nlp",
      emotion_model: "client-side-emotion-heuristic",
      mode: "client_side_browser_fallback",
      load_error: "FastAPI backend not connected; running in-browser NLP fallback.",
    },
    websocket_clients: 1,
    live_sources: {
      hackernews: { configured: true, mode: "public_cors_api" },
      rss: { configured: false, mode: "requires_fastapi_backend" },
      youtube: { configured: false, mode: "requires_fastapi_backend" },
      reddit: { configured: false, mode: "requires_fastapi_backend" },
      x: { configured: false, mode: "requires_fastapi_backend" },
    },
  };
}

export function localAuth(
  mode: "register" | "login",
  email: string,
  fullName = "Analyst"
): { access_token: string; user: UserProfile } {
  const usersRaw = typeof window !== "undefined" ? localStorage.getItem(USERS_KEY) : null;
  const users: Record<string, UserProfile> = usersRaw ? JSON.parse(usersRaw) : {};
  const key = email.toLowerCase();

  let user = users[key];
  if (mode === "register" || !user) {
    user = {
      id: Date.now(),
      full_name: fullName || email.split("@")[0],
      email: key,
      role: "analyst",
      is_active: true,
      created_at: new Date().toISOString(),
    };
    users[key] = user;
    if (typeof window !== "undefined") {
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
    }
  }

  return {
    access_token: `local-demo-token-${btoa(key)}`,
    user,
  };
}

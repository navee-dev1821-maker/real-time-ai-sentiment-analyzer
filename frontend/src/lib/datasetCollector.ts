import type { SentimentLabel, SentimentResult } from "@/types/sentiment";

export type DatasetLanguage = "en" | "ta" | "te" | "ml" | "kn";
export type ScriptType = "native" | "transliterated" | "mixed";
export type PrimaryEmotion = "Joy" | "Anger" | "Sadness" | "Fear" | "Surprise" | "Neutral";

export interface StructuredDatasetEntry {
  id: string;
  text: string;
  language: DatasetLanguage;
  script_type: ScriptType;
  sentiment: SentimentLabel;
  primary_emotion: PrimaryEmotion;
  intensity: 1 | 2 | 3 | 4 | 5;
  has_negation: boolean;
  has_emoji_slang: boolean;
  source: string;
  verified: boolean;
}

const DATASET_STORAGE_KEY = "sweety_structured_dataset_v1";

const INDIC_SCRIPT_REGEX = /[\u0B80-\u0BFF\u0C00-\u0C7F\u0C80-\u0CFF\u0D00-\u0D7F]/;
const LATIN_WORD_REGEX = /[a-zA-Z]{2,}/;
const EMOJI_REGEX = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
const SLANG_REGEX = /\b(semma|mass|machan|machi|mokkai|bro|guru|maga|masth|keka|racha|adipoli|pwoli|poli|kidu|kidilan|sakkath|sakath|chennagide|bagundi|nalla)\b/i;
const NEGATION_REGEX = /\b(not|no|never|neither|isn't|isnt|don't|dont|can't|cant|won't|wont|didn't|didnt|illa|illai|alla|ledu|ledhu|kaadu|kadhu|beda)\b|[இல்லை|లేదు|కాదు|ഇല്ല|അല്ല|ಇಲ್ಲ|ಬೇಡ]/i;

const SUPPORTED_LANGUAGES = new Set<DatasetLanguage>(["en", "ta", "te", "ml", "kn"]);

export function normalizeDatasetLanguage(lang: string): DatasetLanguage {
  const lower = lang.toLowerCase() as DatasetLanguage;
  return SUPPORTED_LANGUAGES.has(lower) ? lower : "en";
}

export function normalizePrimaryEmotion(emotion: string): PrimaryEmotion {
  const cap = emotion.charAt(0).toUpperCase() + emotion.slice(1).toLowerCase();
  if (["Joy", "Anger", "Sadness", "Fear", "Surprise", "Neutral"].includes(cap)) {
    return cap as PrimaryEmotion;
  }
  return "Neutral";
}

export function inferScriptType(text: string, language: DatasetLanguage): ScriptType {
  const hasIndic = INDIC_SCRIPT_REGEX.test(text);
  const hasLatin = LATIN_WORD_REGEX.test(text);
  if (hasIndic && hasLatin) return "mixed";
  if (hasIndic) return "native";
  if (language !== "en") return "transliterated";
  return "native";
}

export function inferIntensity(text: string, confidenceScore: number, sentiment: SentimentLabel): 1 | 2 | 3 | 4 | 5 {
  if (sentiment === "Neutral") return confidenceScore >= 75 ? 2 : 1;
  const excl = (text.match(/!/g) || []).length;
  const hasCaps = /\b[A-Z]{3,}\b/.test(text);
  const boost = (excl > 0 ? 5 : 0) + (hasCaps ? 5 : 0);
  const effective = confidenceScore + boost;
  if (effective >= 92) return 5;
  if (effective >= 80) return 4;
  if (effective >= 68) return 3;
  return 2;
}

export function buildStructuredEntry(
  result: SentimentResult,
  verified = false
): StructuredDatasetEntry {
  const language = normalizeDatasetLanguage(result.detected_language);
  const text = result.original_text;
  return {
    id: `sw_${result.id ?? Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    text,
    language,
    script_type: inferScriptType(text, language),
    sentiment: result.predicted_sentiment,
    primary_emotion: normalizePrimaryEmotion(result.emotion),
    intensity: inferIntensity(text, result.confidence_score, result.predicted_sentiment),
    has_negation: NEGATION_REGEX.test(text),
    has_emoji_slang: EMOJI_REGEX.test(text) || SLANG_REGEX.test(text),
    source: result.source || "user_input",
    verified,
  };
}

export function getStructuredDataset(): StructuredDatasetEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(DATASET_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StructuredDatasetEntry[]) : [];
  } catch {
    return [];
  }
}

export function upsertStructuredEntry(entry: StructuredDatasetEntry): StructuredDatasetEntry[] {
  if (typeof window === "undefined") return [entry];
  const existing = getStructuredDataset();
  const idx = existing.findIndex((item) => item.id === entry.id);
  const updated =
    idx >= 0
      ? existing.map((item, i) => (i === idx ? entry : item))
      : [entry, ...existing].slice(0, 1000);
  try {
    localStorage.setItem(DATASET_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage quota errors
  }
  return updated;
}

export function datasetToCSV(entries: StructuredDatasetEntry[]): string {
  const headers: Array<keyof StructuredDatasetEntry> = [
    "id",
    "text",
    "language",
    "script_type",
    "sentiment",
    "primary_emotion",
    "intensity",
    "has_negation",
    "has_emoji_slang",
    "source",
    "verified",
  ];
  const escape = (val: unknown) => {
    const str = String(val ?? "");
    return `"${str.replace(/"/g, '""')}"`;
  };
  const rows = entries.map((e) => headers.map((h) => escape(e[h])).join(","));
  return [headers.join(","), ...rows].join("\n");
}

export function downloadStructuredDatasetCSV(entries?: StructuredDatasetEntry[]): void {
  if (typeof window === "undefined") return;
  const data = entries ?? getStructuredDataset();
  const csv = datasetToCSV(data);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "sweety-sentiment-dataset.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadStructuredDatasetJSON(entries?: StructuredDatasetEntry[]): void {
  if (typeof window === "undefined") return;
  const data = entries ?? getStructuredDataset();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "sweety-sentiment-dataset.json";
  a.click();
  URL.revokeObjectURL(url);
}

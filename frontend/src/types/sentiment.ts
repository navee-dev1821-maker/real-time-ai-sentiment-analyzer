export type SentimentLabel = "Positive" | "Negative" | "Neutral";

export interface SentimentResult {
  id?: number;
  original_text: string;
  cleaned_text: string;
  predicted_sentiment: SentimentLabel;
  confidence_score: number;
  emotion: string;
  emotion_scores: Record<string, number>;
  sentiment_scores: Record<string, number>;
  detected_language: string;
  source: string;
  source_author?: string | null;
  source_url?: string | null;
  is_demo: boolean;
  collected_at?: string | null;
  analysis_timestamp: string;
}

export interface DashboardSummary {
  total_analyzed: number;
  positive_count: number;
  negative_count: number;
  neutral_count: number;
  positive_percentage: number;
  negative_percentage: number;
  neutral_percentage: number;
  average_confidence: number;
  emotion_distribution: Record<string, number>;
  language_distribution: Record<string, number>;
  source_distribution: Record<string, number>;
  recent_records: SentimentResult[];
}

export interface HistoryResponse {
  total: number;
  page: number;
  page_size: number;
  items: SentimentResult[];
}

export interface CSVUploadResponse {
  filename: string;
  total_rows: number;
  processed_rows: number;
  failed_rows: number;
  summary: Record<string, number>;
  results: SentimentResult[];
}

export interface LiveFetchResponse {
  source_type: string;
  is_demo: boolean;
  status_message: string;
  fetched_count: number;
  collected_at: string;
  results: SentimentResult[];
}

export interface SystemStatus {
  project_code: string;
  environment: string;
  database: {
    type: string;
    connected: boolean;
  };
  ai_engine: {
    transformer_enabled: boolean;
    models_loaded: boolean;
    sentiment_model: string;
    emotion_model: string;
    mode: string;
    load_error?: string | null;
  };
  websocket_clients: number;
  live_sources: Record<string, { configured: boolean; mode: string }>;
}

export interface UserProfile {
  id: number;
  full_name: string;
  email: string;
  role: string;
  is_active: boolean;
  created_at: string;
}

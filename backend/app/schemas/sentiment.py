from datetime import datetime
from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field


SentimentLabel = Literal["Positive", "Negative", "Neutral"]


class TextAnalysisRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=5000, description="Text to analyze")
    source: str = Field(default="manual_input", max_length=64)
    source_author: Optional[str] = Field(default=None, max_length=128)
    source_url: Optional[str] = Field(default=None, max_length=512)


class SentimentAnalysisResult(BaseModel):
    id: Optional[int] = None
    original_text: str
    cleaned_text: str
    predicted_sentiment: SentimentLabel
    confidence_score: float
    emotion: str
    emotion_scores: Dict[str, float]
    sentiment_scores: Dict[str, float]
    detected_language: str
    source: str
    source_author: Optional[str] = None
    source_url: Optional[str] = None
    is_demo: bool = False
    collected_at: Optional[datetime] = None
    analysis_timestamp: datetime

    model_config = {"from_attributes": True}


class LiveFetchRequest(BaseModel):
    source_type: Literal["rss", "hackernews", "youtube", "reddit", "x", "demo"]
    query_or_url: str = Field(..., min_length=1, max_length=512)
    limit: int = Field(default=10, ge=1, le=50)


class LiveFetchResponse(BaseModel):
    source_type: str
    is_demo: bool
    status_message: str
    fetched_count: int
    collected_at: datetime
    results: List[SentimentAnalysisResult]


class DashboardSummary(BaseModel):
    total_analyzed: int
    positive_count: int
    negative_count: int
    neutral_count: int
    positive_percentage: float
    negative_percentage: float
    neutral_percentage: float
    average_confidence: float
    emotion_distribution: Dict[str, int]
    language_distribution: Dict[str, int]
    source_distribution: Dict[str, int]
    recent_records: List[SentimentAnalysisResult]


class HistoryResponse(BaseModel):
    total: int
    page: int
    page_size: int
    items: List[SentimentAnalysisResult]


class CSVUploadResponse(BaseModel):
    filename: str
    total_rows: int
    processed_rows: int
    failed_rows: int
    summary: Dict[str, int]
    results: List[SentimentAnalysisResult]

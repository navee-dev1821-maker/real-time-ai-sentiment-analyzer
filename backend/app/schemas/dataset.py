from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, Field


DatasetLanguage = Literal["en", "ta", "te", "ml", "kn"]
ScriptType = Literal["native", "transliterated", "mixed"]
DatasetSentiment = Literal["Positive", "Negative", "Neutral"]
PrimaryEmotion = Literal["Joy", "Anger", "Sadness", "Fear", "Surprise", "Neutral"]


class DatasetEntryCreate(BaseModel):
    id: Optional[str] = Field(default=None, max_length=64)
    text: str = Field(..., min_length=1, max_length=5000)
    language: DatasetLanguage = "en"
    script_type: ScriptType = "native"
    sentiment: DatasetSentiment
    primary_emotion: PrimaryEmotion = "Neutral"
    intensity: int = Field(default=3, ge=1, le=5)
    has_negation: bool = False
    has_emoji_slang: bool = False
    source: str = Field(default="user_input", max_length=64)
    verified: bool = False


class DatasetEntryUpdate(BaseModel):
    sentiment: Optional[DatasetSentiment] = None
    primary_emotion: Optional[PrimaryEmotion] = None
    intensity: Optional[int] = Field(default=None, ge=1, le=5)
    verified: bool = True


class DatasetEntryResponse(BaseModel):
    id: str
    text: str
    language: str
    script_type: str
    sentiment: str
    primary_emotion: str
    intensity: int
    has_negation: bool
    has_emoji_slang: bool
    source: str
    verified: bool
    created_at: datetime

    model_config = {"from_attributes": True}

from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "Real-Time AI Sentiment Analyzer"
    PROJECT_CODE: str = "CS-B-G11"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    API_V1_PREFIX: str = "/api"

    SECRET_KEY: str = "dev-secret-key-change-in-production-cs-b-g11"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    ALGORITHM: str = "HS256"

    CORS_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000"

    DATABASE_URL: str = "sqlite:///./sentiment_dev.db"

    SENTIMENT_MODEL_NAME: str = "cardiffnlp/twitter-xlm-roberta-base-sentiment-multilingual"
    EMOTION_MODEL_NAME: str = "j-hartmann/emotion-english-distilroberta-base"
    ENABLE_LOCAL_TRANSFORMERS: bool = True
    HF_TOKEN: str = ""

    RATE_LIMIT_REQUESTS: int = 120
    RATE_LIMIT_WINDOW_SECONDS: int = 60

    YOUTUBE_API_KEY: str = ""
    REDDIT_CLIENT_ID: str = ""
    REDDIT_CLIENT_SECRET: str = ""
    REDDIT_USER_AGENT: str = "CS-B-G11-SentimentAnalyzer/1.0"
    X_BEARER_TOKEN: str = ""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    @property
    def is_youtube_configured(self) -> bool:
        return bool(self.YOUTUBE_API_KEY.strip())

    @property
    def is_reddit_configured(self) -> bool:
        return bool(self.REDDIT_CLIENT_ID.strip() and self.REDDIT_CLIENT_SECRET.strip())

    @property
    def is_x_configured(self) -> bool:
        return bool(self.X_BEARER_TOKEN.strip())


@lru_cache
def get_settings() -> Settings:
    return Settings()

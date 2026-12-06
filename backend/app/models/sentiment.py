from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import relationship
from app.core.database import Base


class SentimentRecord(Base):
    __tablename__ = "sentiment_records"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    original_text = Column(Text, nullable=False)
    cleaned_text = Column(Text, nullable=False)

    predicted_sentiment = Column(String(20), index=True, nullable=False)  # Positive | Negative | Neutral
    confidence_score = Column(Float, nullable=False)  # 0.0 - 100.0
    emotion = Column(String(32), index=True, nullable=False, default="neutral")
    emotion_scores = Column(JSON, nullable=False, default=dict)
    sentiment_scores = Column(JSON, nullable=False, default=dict)

    detected_language = Column(String(16), index=True, nullable=False, default="en")
    source = Column(String(64), index=True, nullable=False, default="manual_input")
    source_author = Column(String(128), nullable=True)
    source_url = Column(String(512), nullable=True)
    is_demo = Column(Boolean, default=False, nullable=False)

    collected_at = Column(DateTime(timezone=True), nullable=True)
    analysis_timestamp = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        index=True,
        nullable=False,
    )

    user = relationship("User", back_populates="analyses")

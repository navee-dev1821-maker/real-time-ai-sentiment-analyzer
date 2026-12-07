from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, Integer, String, Text
from app.core.database import Base


class DatasetRecord(Base):
    __tablename__ = "dataset_records"

    id = Column(String(64), primary_key=True, index=True)
    text = Column(Text, nullable=False)
    language = Column(String(8), index=True, nullable=False, default="en")
    script_type = Column(String(20), index=True, nullable=False, default="native")
    sentiment = Column(String(20), index=True, nullable=False)
    primary_emotion = Column(String(20), index=True, nullable=False, default="Neutral")
    intensity = Column(Integer, nullable=False, default=3)
    has_negation = Column(Boolean, nullable=False, default=False)
    has_emoji_slang = Column(Boolean, nullable=False, default=False)
    source = Column(String(64), nullable=False, default="user_input")
    verified = Column(Boolean, nullable=False, default=False)
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

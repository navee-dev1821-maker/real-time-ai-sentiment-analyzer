import csv
import io
import os
import uuid
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.dataset import DatasetRecord
from app.schemas.dataset import (
    DatasetEntryCreate,
    DatasetEntryResponse,
    DatasetEntryUpdate,
)

router = APIRouter(prefix="/dataset", tags=["Structured Dataset Collection"])

CSV_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "data")
CSV_PATH = os.path.join(CSV_DIR, "sweety_sentiment_dataset.csv")
CSV_FIELDS = [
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
]


def _append_to_csv(record: DatasetRecord) -> None:
    os.makedirs(CSV_DIR, exist_ok=True)
    file_exists = os.path.exists(CSV_PATH)
    with open(CSV_PATH, mode="a", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=CSV_FIELDS)
        if not file_exists:
            writer.writeheader()
        writer.writerow({field: getattr(record, field) for field in CSV_FIELDS})


@router.post("/collect", response_model=DatasetEntryResponse)
def collect_dataset_entry(payload: DatasetEntryCreate, db: Session = Depends(get_db)):
    entry_id = payload.id or f"sw_{uuid.uuid4().hex[:12]}"
    existing = db.query(DatasetRecord).filter(DatasetRecord.id == entry_id).first()
    if existing:
        existing.sentiment = payload.sentiment
        existing.primary_emotion = payload.primary_emotion
        existing.intensity = payload.intensity
        existing.verified = payload.verified
        db.commit()
        db.refresh(existing)
        return DatasetEntryResponse.model_validate(existing)

    record = DatasetRecord(
        id=entry_id,
        text=payload.text,
        language=payload.language,
        script_type=payload.script_type,
        sentiment=payload.sentiment,
        primary_emotion=payload.primary_emotion,
        intensity=payload.intensity,
        has_negation=payload.has_negation,
        has_emoji_slang=payload.has_emoji_slang,
        source=payload.source,
        verified=payload.verified,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    _append_to_csv(record)
    return DatasetEntryResponse.model_validate(record)


@router.get("/records", response_model=List[DatasetEntryResponse])
def list_dataset_records(db: Session = Depends(get_db)):
    records = db.query(DatasetRecord).order_by(desc(DatasetRecord.created_at)).limit(500).all()
    return [DatasetEntryResponse.model_validate(r) for r in records]


@router.patch("/records/{record_id}/verify", response_model=DatasetEntryResponse)
def verify_dataset_record(
    record_id: str, payload: DatasetEntryUpdate, db: Session = Depends(get_db)
):
    record = db.query(DatasetRecord).filter(DatasetRecord.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Dataset record not found")
    if payload.sentiment is not None:
        record.sentiment = payload.sentiment
    if payload.primary_emotion is not None:
        record.primary_emotion = payload.primary_emotion
    if payload.intensity is not None:
        record.intensity = payload.intensity
    record.verified = payload.verified
    db.commit()
    db.refresh(record)
    return DatasetEntryResponse.model_validate(record)


@router.get("/export/csv")
def export_dataset_csv(db: Session = Depends(get_db)):
    records = db.query(DatasetRecord).order_by(desc(DatasetRecord.created_at)).all()
    buf = io.StringIO()
    writer = csv.DictWriter(buf, fieldnames=CSV_FIELDS)
    writer.writeheader()
    for r in records:
        writer.writerow({field: getattr(r, field) for field in CSV_FIELDS})
    return Response(
        content=buf.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="sweety-sentiment-dataset.csv"'},
    )

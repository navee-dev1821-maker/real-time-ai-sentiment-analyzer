from collections import Counter
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.sentiment import SentimentRecord
from app.schemas.sentiment import DashboardSummary, HistoryResponse, SentimentAnalysisResult
from app.services.report_generator import generate_sentiment_pdf_report

router = APIRouter(tags=["Analytics & History"])


@router.get("/analytics/summary", response_model=DashboardSummary)
def get_dashboard_summary(db: Session = Depends(get_db)):
    records = db.query(SentimentRecord).order_by(desc(SentimentRecord.analysis_timestamp)).all()
    total = len(records)

    pos = sum(1 for r in records if r.predicted_sentiment == "Positive")
    neg = sum(1 for r in records if r.predicted_sentiment == "Negative")
    neu = sum(1 for r in records if r.predicted_sentiment == "Neutral")

    avg_conf = round(sum(r.confidence_score for r in records) / total, 2) if total else 0.0
    emotion_dist = dict(Counter(r.emotion for r in records))
    lang_dist = dict(Counter(r.detected_language for r in records))
    source_dist = dict(Counter(r.source for r in records))

    return DashboardSummary(
        total_analyzed=total,
        positive_count=pos,
        negative_count=neg,
        neutral_count=neu,
        positive_percentage=round((pos / total) * 100, 1) if total else 0.0,
        negative_percentage=round((neg / total) * 100, 1) if total else 0.0,
        neutral_percentage=round((neu / total) * 100, 1) if total else 0.0,
        average_confidence=avg_conf,
        emotion_distribution=emotion_dist,
        language_distribution=lang_dist,
        source_distribution=source_dist,
        recent_records=[SentimentAnalysisResult.model_validate(r) for r in records[:15]],
    )


@router.get("/history", response_model=HistoryResponse)
def get_analysis_history(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    sentiment: Optional[str] = Query(None),
    source: Optional[str] = Query(None),
    language: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    query = db.query(SentimentRecord)
    if sentiment and sentiment != "All":
        query = query.filter(SentimentRecord.predicted_sentiment == sentiment)
    if source and source != "All":
        query = query.filter(SentimentRecord.source == source)
    if language and language != "All":
        query = query.filter(SentimentRecord.detected_language == language)
    if search:
        query = query.filter(SentimentRecord.original_text.ilike(f"%{search}%"))

    total = query.count()
    items = (
        query.order_by(desc(SentimentRecord.analysis_timestamp))
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )

    return HistoryResponse(
        total=total,
        page=page,
        page_size=page_size,
        items=[SentimentAnalysisResult.model_validate(r) for r in items],
    )


@router.delete("/history/{record_id}")
def delete_history_record(record_id: int, db: Session = Depends(get_db)):
    record = db.query(SentimentRecord).filter(SentimentRecord.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")
    db.delete(record)
    db.commit()
    return {"status": "deleted", "id": record_id}


@router.get("/reports/pdf")
def download_pdf_report(db: Session = Depends(get_db)):
    records = db.query(SentimentRecord).order_by(desc(SentimentRecord.analysis_timestamp)).limit(200).all()
    pdf_bytes = generate_sentiment_pdf_report(records)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="cs-b-g11-sentiment-report.pdf"'},
    )

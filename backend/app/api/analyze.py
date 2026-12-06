import csv
import io
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user_optional
from app.models.sentiment import SentimentRecord
from app.models.user import User
from app.schemas.sentiment import (
    CSVUploadResponse,
    LiveFetchRequest,
    LiveFetchResponse,
    SentimentAnalysisResult,
    TextAnalysisRequest,
)
from app.services.ai_engine import ai_engine
from app.services.live_sources import live_collector
from app.services.websocket_manager import ws_manager

router = APIRouter(prefix="/analyze", tags=["Sentiment Analysis"])


def _persist_and_format(
    db: Session,
    analysis: dict,
    source: str,
    user_id: Optional[int],
    source_author: Optional[str] = None,
    source_url: Optional[str] = None,
    is_demo: bool = False,
    collected_at: Optional[datetime] = None,
) -> SentimentAnalysisResult:
    record = SentimentRecord(
        user_id=user_id,
        original_text=analysis["original_text"],
        cleaned_text=analysis["cleaned_text"],
        predicted_sentiment=analysis["predicted_sentiment"],
        confidence_score=analysis["confidence_score"],
        emotion=analysis["emotion"],
        emotion_scores=analysis["emotion_scores"],
        sentiment_scores=analysis["sentiment_scores"],
        detected_language=analysis["detected_language"],
        source=source,
        source_author=source_author,
        source_url=source_url,
        is_demo=is_demo,
        collected_at=collected_at or analysis["analysis_timestamp"],
        analysis_timestamp=analysis["analysis_timestamp"],
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return SentimentAnalysisResult.model_validate(record)


@router.post("/text", response_model=SentimentAnalysisResult)
async def analyze_text(
    payload: TextAnalysisRequest,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    analysis = ai_engine.analyze(payload.text)
    result = _persist_and_format(
        db=db,
        analysis=analysis,
        source=payload.source,
        user_id=current_user.id if current_user else None,
        source_author=payload.source_author,
        source_url=payload.source_url,
        is_demo=False,
    )
    await ws_manager.broadcast_json(
        {"event": "new_sentiment", "data": result.model_dump(mode="json")}
    )
    return result


@router.post("/csv", response_model=CSVUploadResponse)
async def analyze_csv(
    file: UploadFile = File(...),
    text_column: str = Form(default="text"),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Please upload a valid .csv file.")

    raw_bytes = await file.read()
    try:
        decoded = raw_bytes.decode("utf-8-sig")
    except UnicodeDecodeError:
        decoded = raw_bytes.decode("latin-1")

    reader = csv.DictReader(io.StringIO(decoded))
    if not reader.fieldnames:
        raise HTTPException(status_code=400, detail="CSV file has no header row.")

    target_col = text_column if text_column in reader.fieldnames else reader.fieldnames[0]
    rows = list(reader)
    if len(rows) > 250:
        rows = rows[:250]

    results: List[SentimentAnalysisResult] = []
    summary = {"Positive": 0, "Negative": 0, "Neutral": 0}
    failed = 0

    for row in rows:
        text_val = (row.get(target_col) or "").strip()
        if not text_val:
            failed += 1
            continue
        analysis = ai_engine.analyze(text_val)
        res = _persist_and_format(
            db=db,
            analysis=analysis,
            source="csv_upload",
            user_id=current_user.id if current_user else None,
            source_author=row.get("author") or row.get("user") or None,
            is_demo=False,
        )
        summary[res.predicted_sentiment] += 1
        results.append(res)

    if results:
        await ws_manager.broadcast_json(
            {
                "event": "batch_sentiment",
                "count": len(results),
                "latest": results[-1].model_dump(mode="json"),
            }
        )

    return CSVUploadResponse(
        filename=file.filename,
        total_rows=len(rows),
        processed_rows=len(results),
        failed_rows=failed,
        summary=summary,
        results=results,
    )


@router.post("/live", response_model=LiveFetchResponse)
async def fetch_and_analyze_live(
    payload: LiveFetchRequest,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    try:
        items, is_demo, status_message = await live_collector.fetch(
            source_type=payload.source_type,
            query_or_url=payload.query_or_url,
            limit=payload.limit,
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Live source fetch failed: {exc}") from exc

    analyzed_results: List[SentimentAnalysisResult] = []
    collected_at = datetime.now(timezone.utc)

    for item in items:
        analysis = ai_engine.analyze(item["text"])
        res = _persist_and_format(
            db=db,
            analysis=analysis,
            source=f"live_{payload.source_type}",
            user_id=current_user.id if current_user else None,
            source_author=item.get("author"),
            source_url=item.get("url"),
            is_demo=is_demo,
            collected_at=item.get("collected_at") or collected_at,
        )
        analyzed_results.append(res)
        await ws_manager.broadcast_json(
            {"event": "new_sentiment", "data": res.model_dump(mode="json")}
        )

    return LiveFetchResponse(
        source_type=payload.source_type,
        is_demo=is_demo,
        status_message=status_message,
        fetched_count=len(analyzed_results),
        collected_at=collected_at,
        results=analyzed_results,
    )

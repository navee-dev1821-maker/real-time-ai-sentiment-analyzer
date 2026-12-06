import io
from datetime import datetime, timezone
from typing import List

from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from app.models.sentiment import SentimentRecord


def generate_sentiment_pdf_report(records: List[SentimentRecord]) -> bytes:
    """Generates a structured PDF analytics report from sentiment records."""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, title="CS-B-G11 Sentiment Analysis Report")
    styles = getSampleStyleSheet()
    elements = []

    total = len(records)
    pos = sum(1 for r in records if r.predicted_sentiment == "Positive")
    neg = sum(1 for r in records if r.predicted_sentiment == "Negative")
    neu = sum(1 for r in records if r.predicted_sentiment == "Neutral")
    avg_conf = round(sum(r.confidence_score for r in records) / total, 2) if total else 0.0

    elements.append(Paragraph("Real-Time AI Sentiment Analyzer (CS-B-G11)", styles["Title"]))
    elements.append(
        Paragraph(
            f"Generated UTC: {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S UTC')}",
            styles["Normal"],
        )
    )
    elements.append(Spacer(1, 14))

    summary_data = [
        ["Metric", "Value"],
        ["Total Analyzed Messages", str(total)],
        ["Positive", f"{pos} ({round((pos / total) * 100, 1) if total else 0}%)"],
        ["Negative", f"{neg} ({round((neg / total) * 100, 1) if total else 0}%)"],
        ["Neutral", f"{neu} ({round((neu / total) * 100, 1) if total else 0}%)"],
        ["Average Confidence", f"{avg_conf}%"],
    ]
    summary_table = Table(summary_data, colWidths=[220, 260])
    summary_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f172a")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("PADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    elements.append(summary_table)
    elements.append(Spacer(1, 18))

    elements.append(Paragraph("Recent Analyzed Records (Top 25)", styles["Heading2"]))
    elements.append(Spacer(1, 8))

    rows = [["Sentiment", "Conf.", "Emotion", "Source", "Text Excerpt"]]
    for rec in records[:25]:
        excerpt = (rec.original_text[:70] + "...") if len(rec.original_text) > 70 else rec.original_text
        rows.append(
            [
                rec.predicted_sentiment,
                f"{rec.confidence_score}%",
                rec.emotion,
                rec.source,
                excerpt,
            ]
        )

    detail_table = Table(rows, colWidths=[65, 48, 65, 85, 220])
    detail_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1e293b")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.lightgrey),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
                ("PADDING", (0, 0), (-1, -1), 4),
            ]
        )
    )
    elements.append(detail_table)

    doc.build(elements)
    buffer.seek(0)
    return buffer.getvalue()

from app.services.ai_engine import SentimentAIEngine


def test_ai_engine_positive_negative_neutral():
    engine = SentimentAIEngine()
    engine.settings.ENABLE_LOCAL_TRANSFORMERS = False

    pos = engine.analyze("This product is amazing, excellent, and I love it!")
    assert pos["predicted_sentiment"] == "Positive"
    assert pos["confidence_score"] > 50.0
    assert pos["detected_language"] == "en"

    neg = engine.analyze("Terrible, awful, and frustrating bug in the system.")
    assert neg["predicted_sentiment"] == "Negative"
    assert neg["confidence_score"] > 50.0

    neu = engine.analyze("The meeting is scheduled for Tuesday morning.")
    assert neu["predicted_sentiment"] == "Neutral"


def test_preprocess_removes_urls():
    cleaned = SentimentAIEngine.preprocess_text("Check https://example.com @john great work!")
    assert "https://example.com" not in cleaned
    assert "@user" in cleaned

import logging
import re
from datetime import datetime, timezone
from typing import Dict, Optional, Tuple

from langdetect import DetectorFactory, detect

from app.core.config import get_settings

DetectorFactory.seed = 0
logger = logging.getLogger(__name__)


class SentimentAIEngine:
    """
    Transformer-based NLP Sentiment & Emotion Engine.
    Uses Hugging Face Transformers (multilingual sentiment + emotion classification)
    with deterministic preprocessing and language detection.
    """

    def __init__(self):
        self.settings = get_settings()
        self._sentiment_pipeline = None
        self._emotion_pipeline = None
        self._model_loaded = False
        self._load_error: Optional[str] = None

    def load_models(self) -> None:
        if self._model_loaded or not self.settings.ENABLE_LOCAL_TRANSFORMERS:
            return
        try:
            from transformers import pipeline

            logger.info("Loading Hugging Face sentiment model: %s", self.settings.SENTIMENT_MODEL_NAME)
            self._sentiment_pipeline = pipeline(
                "sentiment-analysis",
                model=self.settings.SENTIMENT_MODEL_NAME,
                tokenizer=self.settings.SENTIMENT_MODEL_NAME,
                top_k=None,
                truncation=True,
                max_length=512,
            )

            logger.info("Loading Hugging Face emotion model: %s", self.settings.EMOTION_MODEL_NAME)
            self._emotion_pipeline = pipeline(
                "text-classification",
                model=self.settings.EMOTION_MODEL_NAME,
                tokenizer=self.settings.EMOTION_MODEL_NAME,
                top_k=None,
                truncation=True,
                max_length=512,
            )
            self._model_loaded = True
            self._load_error = None
            logger.info("Transformer NLP models loaded successfully.")
        except Exception as exc:
            self._load_error = str(exc)
            logger.warning("Could not load Hugging Face models (%s). Using lexicon fallback.", exc)

    @property
    def status(self) -> Dict[str, object]:
        return {
            "transformer_enabled": self.settings.ENABLE_LOCAL_TRANSFORMERS,
            "models_loaded": self._model_loaded,
            "sentiment_model": self.settings.SENTIMENT_MODEL_NAME,
            "emotion_model": self.settings.EMOTION_MODEL_NAME,
            "mode": "huggingface_transformer" if self._model_loaded else "lexicon_fallback",
            "load_error": self._load_error,
        }

    @staticmethod
    def preprocess_text(text: str) -> str:
        cleaned = re.sub(r"http\S+|www\.\S+", "", text)
        cleaned = re.sub(r"@\w+", "@user", cleaned)
        cleaned = re.sub(r"\s+", " ", cleaned).strip()
        return cleaned if cleaned else text.strip()

    @staticmethod
    def detect_language(text: str) -> str:
        try:
            if len(text.strip()) < 3:
                return "en"
            return detect(text)
        except Exception:
            return "en"

    @staticmethod
    def _normalize_sentiment_label(raw_label: str) -> str:
        label = raw_label.strip().lower()
        if label in {"positive", "pos", "label_2", "5 stars", "4 stars"}:
            return "Positive"
        if label in {"negative", "neg", "label_0", "1 star", "2 stars"}:
            return "Negative"
        return "Neutral"

    def _lexicon_fallback(self, text: str) -> Tuple[str, float, Dict[str, float], str, Dict[str, float]]:
        """Deterministic fallback used only when local transformer weights are unavailable."""
        lower = text.lower()
        positive_words = {
            "great", "good", "excellent", "amazing", "love", "awesome", "happy",
            "fantastic", "wonderful", "best", "brilliant", "success", "win", "excited",
            "helpful", "fast", "clean", "impressive", "positive", "enjoy",
        }
        negative_words = {
            "bad", "terrible", "awful", "hate", "worst", "poor", "broken", "fail",
            "failure", "sad", "angry", "disappointed", "slow", "bug", "crash",
            "horrible", "error", "negative", "useless", "frustrating",
        }
        tokens = set(re.findall(r"\b\w+\b", lower))
        pos_hits = len(tokens & positive_words)
        neg_hits = len(tokens & negative_words)

        if pos_hits > neg_hits:
            sentiment = "Positive"
            conf = min(96.0, 68.0 + pos_hits * 8.5)
            scores = {"Positive": round(conf, 2), "Neutral": round((100 - conf) * 0.7, 2), "Negative": round((100 - conf) * 0.3, 2)}
            emotion = "joy"
            emotion_scores = {"joy": round(conf, 2), "neutral": round(100 - conf, 2)}
        elif neg_hits > pos_hits:
            sentiment = "Negative"
            conf = min(96.0, 68.0 + neg_hits * 8.5)
            scores = {"Negative": round(conf, 2), "Neutral": round((100 - conf) * 0.7, 2), "Positive": round((100 - conf) * 0.3, 2)}
            emotion = "anger" if any(w in tokens for w in {"hate", "angry", "frustrating"}) else "sadness"
            emotion_scores = {emotion: round(conf, 2), "neutral": round(100 - conf, 2)}
        else:
            sentiment = "Neutral"
            conf = 74.5
            scores = {"Neutral": 74.5, "Positive": 13.5, "Negative": 12.0}
            emotion = "neutral"
            emotion_scores = {"neutral": 74.5, "surprise": 13.0, "joy": 12.5}

        return sentiment, round(conf, 2), scores, emotion, emotion_scores

    def analyze(self, text: str) -> Dict[str, object]:
        if not self._model_loaded and self.settings.ENABLE_LOCAL_TRANSFORMERS:
            self.load_models()

        cleaned = self.preprocess_text(text)
        language = self.detect_language(cleaned)

        if self._model_loaded and self._sentiment_pipeline is not None:
            raw_sent = self._sentiment_pipeline(cleaned[:512])
            items = raw_sent[0] if isinstance(raw_sent[0], list) else raw_sent
            sentiment_scores: Dict[str, float] = {"Positive": 0.0, "Negative": 0.0, "Neutral": 0.0}
            for item in items:
                norm_label = self._normalize_sentiment_label(item["label"])
                sentiment_scores[norm_label] = round(
                    sentiment_scores.get(norm_label, 0.0) + float(item["score"]) * 100.0, 2
                )

            predicted_sentiment = max(sentiment_scores, key=sentiment_scores.get)
            confidence_score = round(sentiment_scores[predicted_sentiment], 2)

            emotion_scores: Dict[str, float] = {}
            top_emotion = "neutral"
            if self._emotion_pipeline is not None:
                raw_emo = self._emotion_pipeline(cleaned[:512])
                emo_items = raw_emo[0] if isinstance(raw_emo[0], list) else raw_emo
                for item in emo_items:
                    emo_label = item["label"].lower()
                    emotion_scores[emo_label] = round(float(item["score"]) * 100.0, 2)
                if emotion_scores:
                    top_emotion = max(emotion_scores, key=emotion_scores.get)
        else:
            (
                predicted_sentiment,
                confidence_score,
                sentiment_scores,
                top_emotion,
                emotion_scores,
            ) = self._lexicon_fallback(cleaned)

        return {
            "original_text": text,
            "cleaned_text": cleaned,
            "predicted_sentiment": predicted_sentiment,
            "confidence_score": confidence_score,
            "emotion": top_emotion,
            "emotion_scores": emotion_scores,
            "sentiment_scores": sentiment_scores,
            "detected_language": language,
            "analysis_timestamp": datetime.now(timezone.utc),
        }


ai_engine = SentimentAIEngine()

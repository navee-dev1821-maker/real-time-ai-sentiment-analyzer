from datetime import datetime, timezone
from fastapi import APIRouter

from app.core.config import get_settings
from app.core.database import check_database_connection
from app.services.ai_engine import ai_engine
from app.services.websocket_manager import ws_manager

router = APIRouter(tags=["System & Settings"])


@router.get("/health")
def health_check():
    settings = get_settings()
    return {
        "status": "ok",
        "project_code": settings.PROJECT_CODE,
        "app_name": settings.APP_NAME,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "database_connected": check_database_connection(),
        "websocket_clients": len(ws_manager.active_connections),
        "ai_engine": ai_engine.status,
    }


@router.get("/settings/status")
def get_system_status():
    settings = get_settings()
    db_type = "postgresql" if "postgresql" in settings.DATABASE_URL else "sqlite"
    return {
        "project_code": settings.PROJECT_CODE,
        "environment": settings.ENVIRONMENT,
        "database": {
            "type": db_type,
            "connected": check_database_connection(),
        },
        "ai_engine": ai_engine.status,
        "websocket_clients": len(ws_manager.active_connections),
        "live_sources": {
            "rss": {"configured": True, "mode": "public_rss"},
            "hackernews": {"configured": True, "mode": "public_api"},
            "youtube": {"configured": settings.is_youtube_configured, "mode": "official_api"},
            "reddit": {"configured": settings.is_reddit_configured, "mode": "official_api"},
            "x": {"configured": settings.is_x_configured, "mode": "official_api"},
        },
    }

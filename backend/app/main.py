from contextlib import asynccontextmanager
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from app.api import api_router
from app.core.config import get_settings
from app.core.database import Base, engine
from app.core.rate_limiter import SlidingWindowRateLimiter
from app.services.websocket_manager import ws_manager

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description="CS-B-G11 Real-Time AI Sentiment Analyzer API with Hugging Face Transformers, WebSockets & PostgreSQL.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(SlidingWindowRateLimiter)

app.include_router(api_router, prefix=settings.API_V1_PREFIX)


@app.get("/health", tags=["System & Settings"])
def root_health_check():
    return {"status": "ok", "project_code": settings.PROJECT_CODE}


@app.websocket("/ws/sentiment")
async def sentiment_websocket(websocket: WebSocket):
    await ws_manager.connect(websocket)
    try:
        await websocket.send_json(
            {
                "event": "connected",
                "message": "Connected to CS-B-G11 Real-Time Sentiment Stream",
            }
        )
        while True:
            # Keep connection alive; handle ping/pong from clients
            msg = await websocket.receive_text()
            if msg == "ping":
                await websocket.send_json({"event": "pong"})
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)
    except Exception:
        ws_manager.disconnect(websocket)

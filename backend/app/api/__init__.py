from fastapi import APIRouter

from app.api.analyze import router as analyze_router
from app.api.analytics import router as analytics_router
from app.api.auth import router as auth_router
from app.api.dataset import router as dataset_router
from app.api.system import router as system_router

api_router = APIRouter()
api_router.include_router(auth_router)
api_router.include_router(analyze_router)
api_router.include_router(analytics_router)
api_router.include_router(dataset_router)
api_router.include_router(system_router)

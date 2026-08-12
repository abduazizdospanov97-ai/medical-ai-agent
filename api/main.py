import sys
import os
from contextlib import asynccontextmanager
from typing import AsyncGenerator

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from loguru import logger

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from config import settings
from database.session import init_db
from services.ml_service import ml_service
from api.routers import predict_router, reports_router, health_router, symptoms_router


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator:
    logger.info("FastAPI ilova ishga tushmoqda...")
    await init_db()

    try:
        await ml_service.load_model()
        logger.info("ML model yuklandi.")
    except FileNotFoundError:
        logger.warning("ML model topilmadi!")

    yield

    logger.info("FastAPI ilova to'xtatilmoqda...")


app = FastAPI(
    title="Medical AI Pre-Diagnostics API",
    description="Tibbiy pre-diagnostika tizimi API",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs" if settings.DEBUG else None,
    redoc_url="/redoc" if settings.DEBUG else None,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

app.include_router(health_router)
app.include_router(predict_router, prefix="/api/v1")
app.include_router(reports_router, prefix="/api/v1")
app.include_router(symptoms_router, prefix="/api/v1")


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.error(f"Global xato: {exc} | URL: {request.url}")
    return JSONResponse(
        status_code=500,
        content={"detail": "Ichki server xatosi"}
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "api.main:app",
        host=settings.API_HOST,
        port=settings.API_PORT,
        reload=settings.DEBUG,
        log_level=settings.LOG_LEVEL.lower(),
    )

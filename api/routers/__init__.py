from .predict import router as predict_router
from .reports import router as reports_router
from .health import router as health_router
from .symptoms import router as symptoms_router

__all__ = ["predict_router", "reports_router", "health_router", "symptoms_router"]

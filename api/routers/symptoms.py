from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from loguru import logger

from services.ml_service import ml_service
from services.gemini_service import gemini_service

router = APIRouter(prefix="/symptoms", tags=["Symptoms & Full Report"])


@router.get("/", response_model=List[str])
async def get_symptoms() -> List[str]:
    if not ml_service.is_model_ready():
        raise HTTPException(status_code=503, detail="Model yuklanmagan")
    from ml.predictor import predictor
    return predictor._feature_columns


class FullReportRequest(BaseModel):
    symptoms: List[str] = Field(..., min_length=1, max_length=20)
    duration_days: int = Field(default=3, ge=1, le=365)
    full_name: str = "Bemor"
    age: int = 25
    past_diseases: str = "Ko'rsatilmagan"
    chronic_diseases: str = "Yo'q"
    allergies: str = "Yo'q"


class FullReportResponse(BaseModel):
    ai_diagnosis: str
    ai_confidence: float
    ai_top_predictions: List[Dict[str, Any]]
    gemini_report: str
    context_notes: List[str]


@router.post("/full-report", response_model=FullReportResponse)
async def full_report(request: FullReportRequest) -> FullReportResponse:
    if not ml_service.is_model_ready():
        raise HTTPException(status_code=503, detail="Model yuklanmagan")

    try:
        symptoms = [s.strip().lower().replace(" ", "_") for s in request.symptoms]

        ai_result = await ml_service.predict(
            symptoms=symptoms,
            age=request.age,
            has_allergies=bool(request.allergies and request.allergies.lower() not in ("yo'q", "yoq", "no", "-")),
            has_chronic_disease=bool(request.chronic_diseases and request.chronic_diseases.lower() not in ("yo'q", "yoq", "no", "-")),
            chronic_disease_text=request.chronic_diseases,
            duration_days=request.duration_days,
        )

        patient_data = {
            "full_name": request.full_name,
            "age": request.age,
            "symptoms": symptoms,
            "duration_days": request.duration_days,
            "past_diseases": request.past_diseases,
            "chronic_diseases": request.chronic_diseases,
            "allergies": request.allergies,
        }
        gemini_report = await gemini_service.format_report(patient_data, ai_result)

        return FullReportResponse(
            ai_diagnosis=ai_result["diagnosis"],
            ai_confidence=ai_result["confidence"],
            ai_top_predictions=ai_result["top_predictions"],
            gemini_report=gemini_report,
            context_notes=ai_result.get("context_notes", []),
        )

    except Exception as e:
        logger.error(f"Full report xatosi: {e}")
        raise HTTPException(status_code=500, detail="Tahlil qilishda xato")

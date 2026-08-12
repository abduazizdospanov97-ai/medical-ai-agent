from fastapi import APIRouter, HTTPException
from loguru import logger

from api.schemas import PredictRequest, PredictResponse, PredictionItem
from services.ml_service import ml_service

router = APIRouter(prefix="/predict", tags=["ML Prediction"])


@router.post("/", response_model=PredictResponse)
async def predict_disease(request: PredictRequest) -> PredictResponse:
    if not ml_service.is_model_ready():
        raise HTTPException(
            status_code=503,
            detail="ML model hali yuklanmagan. Keyinroq urinib ko'ring."
        )

    try:
        result = await ml_service.predict(request.symptoms)
        return PredictResponse(
            diagnosis=result["diagnosis"],
            confidence=result["confidence"],
            top_predictions=[
                PredictionItem(**p) for p in result["top_predictions"]
            ]
        )
    except RuntimeError as e:
        logger.error(f"Bashorat xatosi: {e}")
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        logger.error(f"Kutilmagan xato: {e}")
        raise HTTPException(status_code=500, detail="Ichki server xatosi")

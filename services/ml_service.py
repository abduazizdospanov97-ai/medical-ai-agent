import asyncio
from typing import List, Dict, Any, Optional
from loguru import logger

from ml.predictor import predictor, PredictionResult, PatientContext


class MLService:
    async def predict(
        self,
        symptoms: List[str],
        age: Optional[int] = None,
        age_out_of_range: bool = False,
        has_allergies: bool = False,
        has_chronic_disease: bool = False,
        chronic_disease_text: str = "",
        duration_days: int = 3,
    ) -> Dict[str, Any]:
        try:
            context = PatientContext(
                age=age or 25,
                age_out_of_range=age_out_of_range,
                has_allergies=has_allergies and has_allergies != "Yo'q",
                has_chronic_disease=has_chronic_disease and has_chronic_disease != "Yo'q",
                chronic_disease_text=chronic_disease_text or "",
                duration_days=duration_days,
            )

            loop = asyncio.get_event_loop()
            result: PredictionResult = await loop.run_in_executor(
                None, lambda: predictor.predict(symptoms, context)
            )

            return {
                "diagnosis": result.diagnosis,
                "confidence": result.confidence,
                "top_predictions": result.top_predictions,
                "context_notes": result.context_notes,
            }
        except FileNotFoundError as e:
            logger.error(f"Model topilmadi: {e}")
            raise RuntimeError(
                "ML model hali o'qitilmagan. "
                "Iltimos, avval 'python scripts/train_model.py' ni ishga tushiring."
            )
        except Exception as e:
            logger.error(f"Bashorat xatosi: {e}")
            raise

    async def load_model(self) -> None:
        loop = asyncio.get_event_loop()
        await loop.run_in_executor(None, predictor.load_model)

    def is_model_ready(self) -> bool:
        return predictor.is_loaded()

    async def get_diseases(self) -> List[str]:
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(None, predictor.get_disease_list)


ml_service = MLService()

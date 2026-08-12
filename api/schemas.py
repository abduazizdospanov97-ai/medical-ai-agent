from pydantic import BaseModel, Field, field_validator
from typing import List, Optional, Dict, Any
from datetime import datetime
from enum import Enum


class ReportStatusEnum(str, Enum):
    pending = "pending"
    approved = "approved"
    rejected = "rejected"
    commented = "commented"


class PredictionItem(BaseModel):
    disease: str
    probability: float


class PredictRequest(BaseModel):
    symptoms: List[str] = Field(..., min_length=1, max_length=20)
    duration_days: int = Field(..., ge=1, le=365)

    @field_validator("symptoms")
    @classmethod
    def validate_symptoms(cls, v: List[str]) -> List[str]:
        return [s.strip().lower() for s in v if s.strip()]


class PredictResponse(BaseModel):
    diagnosis: str
    confidence: float
    top_predictions: List[PredictionItem]


class UserOut(BaseModel):
    id: int
    telegram_id: int
    full_name: str
    age: int
    age_out_of_range: bool
    created_at: datetime

    class Config:
        from_attributes = True


class ReportOut(BaseModel):
    id: int
    user_id: int
    ai_diagnosis: Optional[str]
    ai_confidence: Optional[float]
    ai_top_predictions: Optional[List[Dict[str, Any]]]
    status: ReportStatusEnum
    doctor_comment: Optional[str]
    duration_days: int
    selected_symptoms: List[str]
    created_at: datetime
    reviewed_at: Optional[datetime]

    class Config:
        from_attributes = True


class DoctorActionRequest(BaseModel):
    report_id: int
    comment: Optional[str] = None


class HealthResponse(BaseModel):
    status: str
    ml_model_ready: bool
    database: str
    version: str = "1.0.0"

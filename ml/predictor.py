import numpy as np
import pandas as pd
import joblib
from pathlib import Path
from loguru import logger
from typing import List, Dict, Optional
from dataclasses import dataclass, field


MODELS_DIR = Path(__file__).parent.parent / "models"

# Kasalliklar va anamnez bog'liqligi (post-processing uchun)
CHRONIC_DISEASE_BOOSTS = {
    "diabet": ["hypoglycemia", "hyperglycemia"],
    "diabetes": ["hypoglycemia", "hyperglycemia"],
    "astma": ["acute bronchitis", "asthma"],
    "asthma": ["acute bronchitis", "asthma"],
    "gipertoniya": ["hypertensive heart disease", "angina"],
    "hypertension": ["hypertensive heart disease", "angina"],
    "yurak": ["angina", "hypertensive heart disease", "sinus bradycardia"],
    "heart": ["angina", "hypertensive heart disease"],
}

ALLERGY_DISEASE_BOOSTS = {
    True: ["allergy", "conjunctivitis due to allergy", "allergic reaction"]
}

DURATION_BOOSTS = {
    "acute": ["acute bronchitis", "strep throat", "influenza", "cystitis"],
    "chronic": ["chronic back pain", "spondylosis", "multiple sclerosis",
                "peripheral nerve disorder", "complex regional pain syndrome"],
}


@dataclass
class PatientContext:
    age: int = 25
    age_out_of_range: bool = False
    has_allergies: bool = False
    has_chronic_disease: bool = False
    chronic_disease_text: str = ""
    duration_days: int = 3


@dataclass
class PredictionResult:
    diagnosis: str
    confidence: float
    top_predictions: List[Dict[str, float]]
    raw_probabilities: Dict[str, float]
    context_notes: List[str] = field(default_factory=list)


class MedicalPredictor:
    _instance: Optional["MedicalPredictor"] = None

    def __new__(cls) -> "MedicalPredictor":
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance._initialized = False
        return cls._instance

    def __init__(self):
        if self._initialized:
            return
        self._model = None
        self._label_encoder = None
        self._feature_columns = None
        self._symptom_weights = None
        self._initialized = True

    def load_model(self) -> None:
        for path in [
            MODELS_DIR / "model.pkl",
            MODELS_DIR / "label_encoder.pkl",
            MODELS_DIR / "feature_columns.pkl",
            MODELS_DIR / "symptom_weights.pkl",
        ]:
            if not path.exists():
                raise FileNotFoundError(
                    f"Model fayl topilmadi: {path}\n"
                    "Avval 'python scripts/train_model.py' ni ishga tushiring."
                )

        logger.info("ML model yuklanmoqda...")
        self._model = joblib.load(MODELS_DIR / "model.pkl")
        self._label_encoder = joblib.load(MODELS_DIR / "label_encoder.pkl")
        self._feature_columns = joblib.load(MODELS_DIR / "feature_columns.pkl")
        self._symptom_weights = joblib.load(MODELS_DIR / "symptom_weights.pkl")
        logger.info(f"Model yuklandi. {len(self._label_encoder.classes_)} ta kasallik.")

    def is_loaded(self) -> bool:
        return self._model is not None

    def predict(
        self,
        symptoms: List[str],
        context: Optional[PatientContext] = None,
    ) -> PredictionResult:
        if not self.is_loaded():
            self.load_model()

        input_vector = self._build_feature_vector(symptoms)
        probabilities = self._model.predict_proba(input_vector)[0].copy()
        classes = self._label_encoder.classes_

        context_notes = []
        if context:
            probabilities, context_notes = self._apply_context(
                probabilities, classes, context
            )

        top_n = min(5, len(classes))
        top_indices = np.argsort(probabilities)[::-1][:top_n]

        top_predictions = [
            {
                "disease": str(classes[idx]),
                "probability": float(round(probabilities[idx] * 100, 2))
            }
            for idx in top_indices
            if probabilities[idx] > 0.005
        ]

        best_idx = top_indices[0]
        return PredictionResult(
            diagnosis=str(classes[best_idx]),
            confidence=float(round(probabilities[best_idx] * 100, 2)),
            top_predictions=top_predictions,
            raw_probabilities={
                str(cls): float(round(prob * 100, 4))
                for cls, prob in zip(classes, probabilities)
                if prob > 0.001
            },
            context_notes=context_notes,
        )

    def _apply_context(
        self,
        probs: np.ndarray,
        classes: np.ndarray,
        ctx: PatientContext,
    ) -> tuple:
        notes = []
        probs = probs.copy()
        class_list = list(classes)

        # Yosh tashqarida bo'lsa ogohlantirish
        if ctx.age_out_of_range:
            notes.append(
                f"Yosh ({ctx.age}) model o'qitilgan diapazondan tashqarida. "
                "Aniqlik pastroq bo'lishi mumkin."
            )

        # Surunkali kasallik bo'lsa mos kasalliklarni kuchaytirish
        if ctx.has_chronic_disease and ctx.chronic_disease_text:
            text_lower = ctx.chronic_disease_text.lower()
            for keyword, diseases in CHRONIC_DISEASE_BOOSTS.items():
                if keyword in text_lower:
                    for disease in diseases:
                        if disease in class_list:
                            idx = class_list.index(disease)
                            probs[idx] *= 1.25
                            notes.append(
                                f"Surunkali kasallik hisobga olindi: '{keyword}'"
                            )
                            break

        # Allergiya bo'lsa mos kasalliklarni kuchaytirish
        if ctx.has_allergies:
            for disease in ALLERGY_DISEASE_BOOSTS[True]:
                if disease in class_list:
                    idx = class_list.index(disease)
                    probs[idx] *= 1.2

        # Davomiylik — uzoq bo'lsa surunkali kasalliklarni kuchaytirish
        if ctx.duration_days >= 14:
            for disease in DURATION_BOOSTS["chronic"]:
                if disease in class_list:
                    idx = class_list.index(disease)
                    probs[idx] *= 1.15
            notes.append(f"Kasallik davomiyligi {ctx.duration_days} kun — surunkali holat ehtimoli oshdi.")
        elif ctx.duration_days <= 3:
            for disease in DURATION_BOOSTS["acute"]:
                if disease in class_list:
                    idx = class_list.index(disease)
                    probs[idx] *= 1.1

        # Qayta normallash
        total = probs.sum()
        if total > 0:
            probs = probs / total

        return probs, notes

    def _build_feature_vector(self, symptoms: List[str]) -> pd.DataFrame:
        vector = {col: 0 for col in self._feature_columns}
        for symptom in symptoms:
            clean = symptom.strip().lower().replace(" ", "_")
            if clean in vector:
                weight = self._symptom_weights.get(clean, 1) if self._symptom_weights else 1
                vector[clean] = weight
            else:
                for col in self._feature_columns:
                    if clean in col or col in clean:
                        weight = self._symptom_weights.get(col, 1) if self._symptom_weights else 1
                        vector[col] = weight
                        break
        return pd.DataFrame([vector])[self._feature_columns]

    def get_disease_list(self) -> List[str]:
        if not self.is_loaded():
            self.load_model()
        return list(self._label_encoder.classes_)


predictor = MedicalPredictor()

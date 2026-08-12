import pandas as pd
import numpy as np
from pathlib import Path
from loguru import logger
from typing import Tuple, List, Dict, Optional


DATA_DIR = Path(__file__).parent.parent / "data"


def load_and_analyze_data() -> Tuple[pd.DataFrame, Optional[pd.DataFrame], Optional[pd.DataFrame]]:
    diseases_path = DATA_DIR / "Diseases_and_Symptoms_dataset.csv"

    if not diseases_path.exists():
        raise FileNotFoundError(
            f"Asosiy dataset topilmadi: {diseases_path}\n"
            "Iltimos, 'data/' papkasiga Diseases_and_Symptoms_dataset.csv ni joylashtiring."
        )

    logger.info("Loading datasets...")
    df_diseases = pd.read_csv(diseases_path)

    description_path = DATA_DIR / "description.csv"
    df_description = pd.read_csv(description_path) if description_path.exists() else None

    diets_path = DATA_DIR / "diets.csv"
    df_diets = pd.read_csv(diets_path) if diets_path.exists() else None

    _analyze_dataset(df_diseases, "Diseases_and_Symptoms")
    return df_diseases, df_description, df_diets


def _analyze_dataset(df: pd.DataFrame, name: str) -> None:
    logger.info(f"\n{'='*50}")
    logger.info(f"Dataset: {name}")
    logger.info(f"Shape: {df.shape}")
    logger.info(f"Columns: {list(df.columns)}")

    if "Disease" in df.columns or df.columns[0].lower() in ["disease", "prognosis"]:
        target_col = df.columns[0]
        disease_col = df[target_col]
        logger.info(f"Kasalliklar soni: {disease_col.nunique()}")
        logger.info(f"Class distribution:\n{disease_col.value_counts().head(10)}")

    symptom_cols = [c for c in df.columns if c.lower() not in ["disease", "prognosis"]]
    logger.info(f"Simptomlar (features) soni: {len(symptom_cols)}")

    missing = df.isnull().sum()
    if missing.any():
        logger.warning(f"Missing values:\n{missing[missing > 0]}")
    else:
        logger.info("Missing values: Yo'q")

    logger.info(f"{'='*50}\n")


def prepare_features(df: pd.DataFrame, severity_map: Optional[Dict[str, int]] = None) -> Tuple[pd.DataFrame, pd.Series, List[str]]:
    target_col = df.columns[0]
    target = df[target_col].astype(str).str.strip()

    feature_cols = [c for c in df.columns if c != target_col]
    features = df[feature_cols].copy()

    for col in feature_cols:
        features[col] = pd.to_numeric(features[col], errors="coerce").fillna(0).astype(int)
        features[col] = (features[col] > 0).astype(int)
        if severity_map:
            clean_name = col.strip().lower().replace(" ", "_")
            weight = severity_map.get(clean_name, 1)
            features[col] = features[col] * weight

    feature_names = [c.strip().lower().replace(" ", "_") for c in feature_cols]
    features.columns = feature_names

    logger.info(f"Feature columns: {len(feature_names)}")
    logger.info(f"Sample features: {feature_names[:10]}")

    return features, target, feature_names


def load_severity_weights() -> Dict[str, int]:
    severity_path = Path(__file__).parent.parent / "database" / "archive (11)" / "Symptom-severity.csv"
    if not severity_path.exists():
        logger.warning(f"Severity map not found at {severity_path}, using defaults (weight=1).")
        return {}
    try:
        df_sev = pd.read_csv(severity_path)
        df_sev["Symptom"] = df_sev["Symptom"].str.strip().str.lower().str.replace(" ", "_")
        severity_map = dict(zip(df_sev["Symptom"], df_sev["weight"]))
        logger.info(f"Loaded {len(severity_map)} symptom severity weights.")
        return severity_map
    except Exception as e:
        logger.error(f"Error loading severity weights: {e}")
        return {}



def get_important_symptoms(feature_names: List[str], importances: np.ndarray, top_n: int = 20) -> Dict[str, float]:
    importance_dict = dict(zip(feature_names, importances))
    sorted_symptoms = sorted(importance_dict.items(), key=lambda x: x[1], reverse=True)
    top_symptoms = dict(sorted_symptoms[:top_n])

    logger.info(f"\nTop {top_n} muhim simptomlar:")
    for symptom, importance in top_symptoms.items():
        logger.info(f"  {symptom}: {importance:.4f}")

    return top_symptoms

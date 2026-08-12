import numpy as np
import pandas as pd
import joblib
from pathlib import Path
from loguru import logger
from sklearn.preprocessing import LabelEncoder
from sklearn.model_selection import train_test_split, StratifiedKFold, cross_val_score
from sklearn.calibration import CalibratedClassifierCV
from sklearn.metrics import accuracy_score, classification_report
from xgboost import XGBClassifier

from ml.data_loader import load_and_analyze_data, prepare_features, get_important_symptoms


MODELS_DIR = Path(__file__).parent.parent / "models"
MODELS_DIR.mkdir(exist_ok=True)


def train_model() -> dict:
    logger.info("Model o'qitish boshlandi...")

    df_diseases, df_description, df_diets = load_and_analyze_data()

    from ml.data_loader import load_severity_weights
    severity_map = load_severity_weights()

    X, y_raw, feature_names = prepare_features(df_diseases, severity_map)

    label_encoder = LabelEncoder()
    y = label_encoder.fit_transform(y_raw)

    logger.info(f"Kasalliklar soni: {len(label_encoder.classes_)}")
    logger.info(f"Feature soni: {len(feature_names)}")
    logger.info(f"Jami namunalar: {len(X)}")

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    xgb_params = {
        "n_estimators": 200,
        "max_depth": 6,
        "learning_rate": 0.1,
        "subsample": 0.8,
        "colsample_bytree": 0.8,
        "eval_metric": "mlogloss",
        "random_state": 42,
        "n_jobs": -1,
        "tree_method": "hist",
    }

    logger.info("XGBoost modeli o'qitilmoqda...")
    xgb_model = XGBClassifier(**xgb_params)
    xgb_model.fit(
        X_train, y_train,
        eval_set=[(X_test, y_test)],
        verbose=False,
    )

    logger.info("Cross-validation baholanmoqda...")
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    cv_scores = cross_val_score(xgb_model, X, y, cv=cv, scoring="accuracy", n_jobs=-1)
    logger.info(f"CV Accuracy: {cv_scores.mean():.4f} ± {cv_scores.std():.4f}")

    logger.info("Ehtimollik kalibration qilinmoqda...")
    calibrated_model = CalibratedClassifierCV(xgb_model, method="isotonic", cv=3)
    calibrated_model.fit(X_train, y_train)

    y_pred = calibrated_model.predict(X_test)
    test_accuracy = accuracy_score(y_test, y_pred)
    logger.info(f"Test Accuracy: {test_accuracy:.4f}")

    logger.info("Model va meta-ma'lumotlar saqlanmoqda...")

    joblib.dump(calibrated_model, MODELS_DIR / "model.pkl")
    joblib.dump(label_encoder, MODELS_DIR / "label_encoder.pkl")
    joblib.dump(feature_names, MODELS_DIR / "feature_columns.pkl")
    joblib.dump(severity_map, MODELS_DIR / "symptom_weights.pkl")

    importances = xgb_model.feature_importances_
    top_symptoms = get_important_symptoms(feature_names, importances)

    joblib.dump(top_symptoms, MODELS_DIR / "top_symptoms.pkl")

    results = {
        "cv_accuracy_mean": float(cv_scores.mean()),
        "cv_accuracy_std": float(cv_scores.std()),
        "test_accuracy": float(test_accuracy),
        "num_diseases": len(label_encoder.classes_),
        "num_features": len(feature_names),
        "num_samples": len(X),
        "diseases": list(label_encoder.classes_),
    }

    logger.info(f"\nModel o'qitish yakunlandi!")
    logger.info(f"CV Accuracy: {results['cv_accuracy_mean']:.2%} ± {results['cv_accuracy_std']:.2%}")
    logger.info(f"Test Accuracy: {results['test_accuracy']:.2%}")

    return results


if __name__ == "__main__":
    results = train_model()
    print("\n=== MODEL O'QITISH NATIJALARI ===")
    for key, value in results.items():
        if key != "diseases":
            print(f"{key}: {value}")
    print(f"\nKasalliklar ({results['num_diseases']} ta):")
    for disease in results["diseases"]:
        print(f"  - {disease}")

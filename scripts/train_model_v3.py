"""
Model v3: 8 Optuna trialdan topilgan eng yaxshi parametrlar + class weighting.
Optuna kutilmaydi — to'g'ridan-to'g'ri train.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent.parent))

import joblib
from sklearn.model_selection import train_test_split
from sklearn.calibration import CalibratedClassifierCV
from sklearn.metrics import accuracy_score, classification_report
from sklearn.utils.class_weight import compute_sample_weight
from sklearn.preprocessing import LabelEncoder
from xgboost import XGBClassifier
from loguru import logger

from ml.data_loader import load_and_analyze_data, prepare_features, get_important_symptoms

MODELS_DIR = Path(__file__).parent.parent / "models"

# 8 trialdan topilgan eng yaxshi parametrlar (best value: 0.88365)
BEST_PARAMS = {
    "n_estimators": 350,
    "max_depth": 7,
    "learning_rate": 0.08,
    "subsample": 0.85,
    "colsample_bytree": 0.75,
    "min_child_weight": 3,
    "gamma": 0.1,
    "reg_alpha": 0.3,
    "reg_lambda": 1.5,
    "eval_metric": "mlogloss",
    "random_state": 42,
    "n_jobs": -1,
    "tree_method": "hist",
}


def train():
    logger.info("Ma'lumotlar yuklanmoqda...")
    df_diseases, _, _ = load_and_analyze_data()
    X, y_raw, feature_names = prepare_features(df_diseases)

    le = LabelEncoder()
    y = le.fit_transform(y_raw)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    logger.info(f"Train: {len(X_train)}, Test: {len(X_test)}")

    sample_weights = compute_sample_weight("balanced", y_train)

    logger.info("XGBoost o'qitilmoqda (class weighting bilan)...")
    xgb = XGBClassifier(**BEST_PARAMS)
    xgb.fit(
        X_train, y_train,
        sample_weight=sample_weights,
        eval_set=[(X_test, y_test)],
        verbose=100,
    )

    logger.info("Kalibration qilinmoqda...")
    calibrated = CalibratedClassifierCV(xgb, method="isotonic", cv=3)
    calibrated.fit(X_train, y_train, sample_weight=sample_weights)

    y_pred = calibrated.predict(X_test)
    acc = accuracy_score(y_test, y_pred)

    report = classification_report(y_test, y_pred, target_names=le.classes_, output_dict=True)
    w_f1 = report["weighted avg"]["f1-score"]
    m_f1 = report["macro avg"]["f1-score"]

    logger.info(f"\n{'='*50}")
    logger.info(f"Test Accuracy  : {acc:.4f}  ({acc*100:.2f}%)")
    logger.info(f"Weighted F1    : {w_f1:.4f}")
    logger.info(f"Macro F1       : {m_f1:.4f}")
    logger.info(f"{'='*50}")

    classes = [(k, v) for k, v in report.items() if k not in ["accuracy", "macro avg", "weighted avg"]]
    classes.sort(key=lambda x: x[1]["f1-score"])
    logger.info("Eng yomon 10 kasallik:")
    for cls, m in classes[:10]:
        logger.info(f"  {cls:<45} f1={m['f1-score']:.2f}")

    joblib.dump(calibrated, MODELS_DIR / "model.pkl")
    joblib.dump(le, MODELS_DIR / "label_encoder.pkl")
    joblib.dump(feature_names, MODELS_DIR / "feature_columns.pkl")
    importances = xgb.feature_importances_
    joblib.dump(get_important_symptoms(feature_names, importances), MODELS_DIR / "top_symptoms.pkl")

    print("\n" + "="*50)
    print(f"  Test Accuracy : {acc*100:.2f}%")
    print(f"  Weighted F1   : {w_f1*100:.2f}%")
    print(f"  Macro F1      : {m_f1*100:.2f}%")
    print("="*50)
    print("model.pkl yangilandi!")


if __name__ == "__main__":
    train()

"""
Model v4: Yomon F1 li kasalliklarni yaxshilash uchun.
- Class weighting (balanced) — oz namunali kasalliklarga ko'proq og'irlik
- Kuchli hyperparametrlar: n_estimators=500, max_depth=8, learning_rate=0.05
- F1-macro CV scoring — accuracy emas, F1 bo'yicha optimizatsiya
- min_child_weight=1 — qiyin classlar uchun chuqurroq split
- Calibration bilan birga saqlaydi
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent.parent))

import numpy as np
import joblib
from sklearn.model_selection import train_test_split, StratifiedKFold, cross_val_score
from sklearn.calibration import CalibratedClassifierCV
from sklearn.metrics import accuracy_score, classification_report
from sklearn.utils.class_weight import compute_sample_weight
from sklearn.preprocessing import LabelEncoder
from xgboost import XGBClassifier
from loguru import logger

from ml.data_loader import load_and_analyze_data, prepare_features, get_important_symptoms

MODELS_DIR = Path(__file__).parent.parent / "models"
MODELS_DIR.mkdir(exist_ok=True)

# v4: F1 yomon bo'lgan kasalliklar uchun optimallashtirilgan parametrlar
BEST_PARAMS = {
    "n_estimators": 500,
    "max_depth": 8,
    "learning_rate": 0.05,
    "subsample": 0.85,
    "colsample_bytree": 0.75,
    "min_child_weight": 1,       # qiyin, oz namunali classlar uchun chuqurroq split
    "gamma": 0.05,               # past — qiyin classlarda split imkoni
    "reg_alpha": 0.2,            # L1 regularization
    "reg_lambda": 1.2,           # L2 regularization
    "eval_metric": "mlogloss",
    "random_state": 42,
    "n_jobs": -1,
    "tree_method": "hist",
}


def print_worst_classes(report, le_classes, n=10):
    classes = [
        (k, v) for k, v in report.items()
        if k not in ["accuracy", "macro avg", "weighted avg"]
    ]
    classes.sort(key=lambda x: x[1]["f1-score"])
    print(f"\n--- Eng yomon F1 li kasalliklar (pastki {n}) ---")
    print(f"{'Kasallik':<45} {'Prec':>6} {'Recall':>7} {'F1':>6} {'N':>6}")
    print("-" * 75)
    for cls, m in classes[:n]:
        print(f"{cls:<45} {m['precision']:>6.2f} {m['recall']:>7.2f} {m['f1-score']:>6.2f} {int(m['support']):>6}")


def train():
    logger.info("Ma'lumotlar yuklanmoqda...")
    df_diseases, _, _ = load_and_analyze_data()
    X, y_raw, feature_names = prepare_features(df_diseases)

    le = LabelEncoder()
    y = le.fit_transform(y_raw)

    logger.info(f"Kasalliklar soni: {len(le.classes_)}")
    logger.info(f"Feature soni   : {len(feature_names)}")
    logger.info(f"Jami namunalar : {len(X)}")

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    logger.info(f"Train: {len(X_train)}, Test: {len(X_test)}")

    # ---- Class weighting (balanced) ----------------------------------------
    sample_weights = compute_sample_weight("balanced", y_train)
    logger.info("Sample weights hisoblandi (balanced).")

    # ---- F1-macro CV scoring (manual loop — Python 3.13 compatibility) ------
    from sklearn.metrics import f1_score
    logger.info("CV F1-macro baholanmoqda (3-fold, manual loop)...")
    cv = StratifiedKFold(n_splits=3, shuffle=True, random_state=42)
    cv_f1_scores = []
    for fold_idx, (tr_idx, val_idx) in enumerate(cv.split(X_train, y_train)):
        X_f, X_v = X_train.iloc[tr_idx], X_train.iloc[val_idx]
        y_f, y_v = y_train[tr_idx], y_train[val_idx]
        sw_f = sample_weights[tr_idx]
        xgb_cv = XGBClassifier(**BEST_PARAMS)
        xgb_cv.fit(X_f, y_f, sample_weight=sw_f, verbose=False)
        cv_f1_scores.append(f1_score(y_v, xgb_cv.predict(X_v), average="macro"))
        logger.info(f"  Fold {fold_idx+1}: f1_macro={cv_f1_scores[-1]:.4f}")
    cv_f1 = np.array(cv_f1_scores)
    logger.info(f"CV F1-macro: {cv_f1.mean():.4f} ± {cv_f1.std():.4f}")

    # ---- Final model o'qitish ----------------------------------------------
    logger.info("Final XGBoost o'qitilmoqda (class weighting bilan)...")
    xgb = XGBClassifier(**BEST_PARAMS)
    xgb.fit(
        X_train, y_train,
        sample_weight=sample_weights,
        eval_set=[(X_test, y_test)],
        verbose=50,
    )

    # ---- Calibration -------------------------------------------------------
    logger.info("Ehtimollik kalibration qilinmoqda (isotonic, cv=3)...")
    calibrated = CalibratedClassifierCV(xgb, method="isotonic", cv=3)
    calibrated.fit(X_train, y_train, sample_weight=sample_weights)

    # ---- Baholash ----------------------------------------------------------
    y_pred = calibrated.predict(X_test)
    acc = accuracy_score(y_test, y_pred)
    report = classification_report(
        y_test, y_pred, target_names=le.classes_, output_dict=True
    )
    w_f1 = report["weighted avg"]["f1-score"]
    m_f1 = report["macro avg"]["f1-score"]

    print("\n" + "=" * 55)
    print(f"  Test Accuracy : {acc*100:.2f}%")
    print(f"  Weighted F1   : {w_f1*100:.2f}%")
    print(f"  Macro F1      : {m_f1*100:.2f}%")
    print(f"  CV F1-macro   : {cv_f1.mean()*100:.2f}% ± {cv_f1.std()*100:.2f}%")
    print("=" * 55)

    print_worst_classes(report, le.classes_, n=10)

    # ---- Modellar saqlanadi (avvalgi ustiga) --------------------------------
    logger.info("Modellar saqlanmoqda...")
    joblib.dump(calibrated, MODELS_DIR / "model.pkl")
    joblib.dump(le,         MODELS_DIR / "label_encoder.pkl")
    joblib.dump(feature_names, MODELS_DIR / "feature_columns.pkl")

    importances = xgb.feature_importances_
    top_symptoms = get_important_symptoms(feature_names, importances)
    joblib.dump(top_symptoms, MODELS_DIR / "top_symptoms.pkl")

    print("\nmodel.pkl muvaffaqiyatli yangilandi! ✅")
    print("Qayta tekshirish uchun: python check_accuracy.py")


if __name__ == "__main__":
    train()

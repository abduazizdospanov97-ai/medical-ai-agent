"""
Model v6: Voting Ensemble — RandomForest + ExtraTrees + XGBoost
Maqsad: 82% → 90%+ aniqlik
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent.parent))

import numpy as np
import joblib
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, f1_score, classification_report
from sklearn.preprocessing import LabelEncoder
from sklearn.ensemble import (
    RandomForestClassifier, ExtraTreesClassifier, VotingClassifier
)
from sklearn.calibration import CalibratedClassifierCV
from xgboost import XGBClassifier
from loguru import logger
import time

from ml.data_loader import load_and_analyze_data, prepare_features, load_severity_weights, get_important_symptoms

MODELS_DIR = Path(__file__).parent.parent / "models"
MODELS_DIR.mkdir(exist_ok=True)


def load_data():
    df, _, _ = load_and_analyze_data()
    sev = load_severity_weights()
    X, y_raw, feats = prepare_features(df, sev)
    le = LabelEncoder()
    y = le.fit_transform(y_raw)
    return X, y, feats, le, sev


def train():
    logger.info("=" * 60)
    logger.info("Model v6: Voting Ensemble (RF + ET + XGB)")
    logger.info("=" * 60)

    logger.info("Ma'lumotlar yuklanmoqda...")
    X, y, feature_names, le, sev = load_data()

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    logger.info(f"Train: {len(X_train):,}  |  Test: {len(X_test):,}  |  Sinflar: {len(le.classes_)}")

    CKPT_RF  = MODELS_DIR / "_ckpt_rf.pkl"
    CKPT_ET  = MODELS_DIR / "_ckpt_et.pkl"
    CKPT_XGB = MODELS_DIR / "_ckpt_xgb.pkl"

    # ── 1. RandomForestClassifier ──────────────────────────────
    if CKPT_RF.exists():
        logger.info("[1/3] RandomForest checkpoint dan yuklanmoqda...")
        rf = joblib.load(CKPT_RF)
    else:
        logger.info("\n[1/3] RandomForest o'qitilmoqda...")
        t0 = time.time()
        rf = RandomForestClassifier(
            n_estimators=500, max_depth=None, min_samples_leaf=1,
            min_samples_split=2, max_features="sqrt", class_weight="balanced",
            random_state=42, n_jobs=-1, verbose=0,
        )
        rf.fit(X_train, y_train)
        joblib.dump(rf, CKPT_RF)
        logger.info(f"    RF o'qitildi [{time.time()-t0:.0f}s], saqlandi.")
    rf_acc = accuracy_score(y_test, rf.predict(X_test))
    logger.info(f"    RF  accuracy: {rf_acc*100:.2f}%")

    # ── 2. ExtraTreesClassifier ────────────────────────────────
    if CKPT_ET.exists():
        logger.info("[2/3] ExtraTrees checkpoint dan yuklanmoqda...")
        et = joblib.load(CKPT_ET)
    else:
        logger.info("[2/3] ExtraTrees o'qitilmoqda...")
        t0 = time.time()
        et = ExtraTreesClassifier(
            n_estimators=500, max_depth=None, min_samples_leaf=1,
            min_samples_split=2, max_features="sqrt", class_weight="balanced",
            random_state=42, n_jobs=-1, verbose=0,
        )
        et.fit(X_train, y_train)
        joblib.dump(et, CKPT_ET)
        logger.info(f"    ET o'qitildi [{time.time()-t0:.0f}s], saqlandi.")
    et_acc = accuracy_score(y_test, et.predict(X_test))
    logger.info(f"    ET  accuracy: {et_acc*100:.2f}%")

    # ── 3. XGBoost ────────────────────────────────────────────
    if CKPT_XGB.exists():
        logger.info("[3/3] XGBoost checkpoint dan yuklanmoqda...")
        xgb = joblib.load(CKPT_XGB)
    else:
        logger.info("[3/3] XGBoost o'qitilmoqda...")
        t0 = time.time()
        xgb = XGBClassifier(
            n_estimators=800, max_depth=8, learning_rate=0.05,
            subsample=0.85, colsample_bytree=0.7, min_child_weight=2,
            gamma=0.05, reg_alpha=0.3, reg_lambda=1.5,
            eval_metric="mlogloss", random_state=42, n_jobs=-1,
            tree_method="hist", verbosity=0,
        )
        xgb.fit(X_train, y_train, eval_set=[(X_test, y_test)], verbose=100)
        joblib.dump(xgb, CKPT_XGB)
        logger.info(f"    XGB o'qitildi [{time.time()-t0:.0f}s], saqlandi.")
    xgb_acc = accuracy_score(y_test, xgb.predict(X_test))
    logger.info(f"    XGB accuracy: {xgb_acc*100:.2f}%")

    # ── 4. Manual Soft Voting (allaqachon o'qitilgan modellar) ─
    logger.info("\nManual Soft Voting ensemble baholanmoqda...")
    t0 = time.time()
    # Har bir modeldan test ehtimolliklari
    proba_rf  = rf.predict_proba(X_test)
    proba_et  = et.predict_proba(X_test)
    proba_xgb = xgb.predict_proba(X_test)
    # O'rtacha (teng og'irlik)
    proba_avg = (proba_rf + proba_et + proba_xgb) / 3.0
    ens_pred  = np.argmax(proba_avg, axis=1)
    ens_acc   = accuracy_score(y_test, ens_pred)
    ens_wf1   = f1_score(y_test, ens_pred, average="weighted")
    ens_mf1   = f1_score(y_test, ens_pred, average="macro")
    logger.info(f"    Ensemble baholash vaqti: [{time.time()-t0:.0f}s]")

    # Ensemble wrapper — predict va predict_proba uchun
    class ManualEnsemble:
        def __init__(self, estimators, classes):
            self.estimators_ = estimators
            self.classes_ = classes

        def predict_proba(self, X):
            avg = np.mean([m.predict_proba(X) for m in self.estimators_], axis=0)
            return avg

        def predict(self, X):
            return self.classes_[np.argmax(self.predict_proba(X), axis=1)]

    ensemble = ManualEnsemble([rf, et, xgb], le.classes_)

    # ── 5. Natijalar ───────────────────────────────────────────
    report = classification_report(
        y_test, ens_pred, target_names=le.classes_, output_dict=True
    )
    worst = sorted(
        [(k, v) for k, v in report.items()
         if k not in ["accuracy", "macro avg", "weighted avg"]],
        key=lambda x: x[1]["f1-score"]
    )

    print("\n" + "=" * 60)
    print(f"  Individual natijalar:")
    print(f"    RandomForest  : {rf_acc*100:.2f}%")
    print(f"    ExtraTrees    : {et_acc*100:.2f}%")
    print(f"    XGBoost       : {xgb_acc*100:.2f}%")
    print(f"  ──────────────────────────────")
    print(f"  Voting Ensemble Accuracy  : {ens_acc*100:.2f}%")
    print(f"  Voting Ensemble Weighted F1: {ens_wf1*100:.2f}%")
    print(f"  Voting Ensemble Macro F1   : {ens_mf1*100:.2f}%")
    print("=" * 60)

    print(f"\n--- Eng yomon F1 (pastki 10) ---")
    print(f"{'Kasallik':<45} {'F1':>6} {'N':>6}")
    print("-" * 58)
    for cls, m in worst[:10]:
        print(f"{cls:<45} {m['f1-score']:>6.2f} {int(m['support']):>6}")

    # ── 6. Saqlash ─────────────────────────────────────────────
    logger.info("\nModellar saqlanmoqda...")
    joblib.dump(ensemble,      MODELS_DIR / "model.pkl")
    joblib.dump(le,            MODELS_DIR / "label_encoder.pkl")
    joblib.dump(feature_names, MODELS_DIR / "feature_columns.pkl")
    joblib.dump(sev,           MODELS_DIR / "symptom_weights.pkl")

    # XGBoost feature importances (ensemble ichidan)
    top_sym = get_important_symptoms(feature_names, xgb.feature_importances_)
    joblib.dump(top_sym, MODELS_DIR / "top_symptoms.pkl")

    print(f"\n✅ model.pkl saqlandi! ({ens_acc*100:.2f}% aniqlik)")
    return ens_acc


if __name__ == "__main__":
    train()

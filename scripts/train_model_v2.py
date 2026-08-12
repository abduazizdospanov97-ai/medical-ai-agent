"""
Model v2 trainer: class weighting + Optuna hyperparameter tuning.
Avvalgi model.pkl ustiga yozadi — bot kodini o'zgartirish shart emas.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent.parent))

import numpy as np
import joblib
import optuna
from optuna.samplers import TPESampler
from sklearn.model_selection import train_test_split, StratifiedKFold, cross_val_score
from sklearn.calibration import CalibratedClassifierCV
from sklearn.metrics import accuracy_score, classification_report
from sklearn.utils.class_weight import compute_sample_weight
from sklearn.preprocessing import LabelEncoder
from xgboost import XGBClassifier
from loguru import logger

from ml.data_loader import load_and_analyze_data, prepare_features, get_important_symptoms

MODELS_DIR = Path(__file__).parent.parent / "models"
N_TRIALS = 30       # har biri ~30s bo'ladi — jami ~15 daqiqa
CV_FOLDS = 3
OPTUNA_SAMPLE = 20000   # Optuna uchun subsample (tez baholash)


def load_data():
    df_diseases, _, _ = load_and_analyze_data()
    X, y_raw, feature_names = prepare_features(df_diseases)
    le = LabelEncoder()
    y = le.fit_transform(y_raw)
    return X, y, feature_names, le


def objective(trial, X_sub, y_sub):
    params = {
        "n_estimators": trial.suggest_int("n_estimators", 150, 400),
        "max_depth": trial.suggest_int("max_depth", 4, 9),
        "learning_rate": trial.suggest_float("learning_rate", 0.03, 0.2, log=True),
        "subsample": trial.suggest_float("subsample", 0.6, 1.0),
        "colsample_bytree": trial.suggest_float("colsample_bytree", 0.5, 1.0),
        "min_child_weight": trial.suggest_int("min_child_weight", 1, 8),
        "gamma": trial.suggest_float("gamma", 0.0, 0.4),
        "reg_alpha": trial.suggest_float("reg_alpha", 0.0, 1.0),
        "reg_lambda": trial.suggest_float("reg_lambda", 0.5, 2.5),
        "eval_metric": "mlogloss",
        "random_state": 42,
        "n_jobs": -1,
        "tree_method": "hist",
    }

    cv = StratifiedKFold(n_splits=CV_FOLDS, shuffle=True, random_state=42)
    sw_sub = compute_sample_weight("balanced", y_sub)

    model = XGBClassifier(**params)
    fold_scores = []
    for train_idx, val_idx in cv.split(X_sub, y_sub):
        X_f, X_v = X_sub.iloc[train_idx], X_sub.iloc[val_idx]
        y_f, y_v = y_sub[train_idx], y_sub[val_idx]
        sw_f = sw_sub[train_idx]
        model.fit(X_f, y_f, sample_weight=sw_f, verbose=False)
        fold_scores.append(accuracy_score(y_v, model.predict(X_v)))
    return float(np.mean(fold_scores))


def train():
    logger.info("Ma'lumotlar yuklanmoqda...")
    X, y, feature_names, le = load_data()

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    logger.info(f"Train: {len(X_train)}, Test: {len(X_test)}")

    # Optuna uchun kichik subsample (tez baholash)
    from sklearn.model_selection import StratifiedShuffleSplit
    sss = StratifiedShuffleSplit(n_splits=1, test_size=None, train_size=OPTUNA_SAMPLE, random_state=42)
    sub_idx, _ = next(sss.split(X_train, y_train))
    X_sub = X_train.iloc[sub_idx]
    y_sub = y_train[sub_idx]
    logger.info(f"Optuna subsample: {len(X_sub)} ta namuna")

    # --- Optuna tuning ---
    logger.info(f"Optuna {N_TRIALS} ta trial boshlandi...")
    optuna.logging.set_verbosity(optuna.logging.WARNING)
    study = optuna.create_study(
        direction="maximize",
        sampler=TPESampler(seed=42),
        study_name="xgb_medical",
    )
    study.optimize(
        lambda trial: objective(trial, X_sub, y_sub),
        n_trials=N_TRIALS,
        show_progress_bar=True,
    )

    best_params = study.best_params
    logger.info(f"Eng yaxshi CV accuracy: {study.best_value:.4f} ({study.best_value*100:.2f}%)")
    logger.info(f"Eng yaxshi parametrlar: {best_params}")

    # --- Final model: best params + class weighting ---
    logger.info("Final model o'qitilmoqda...")
    sample_weights = compute_sample_weight("balanced", y_train)

    final_params = {**best_params, "eval_metric": "mlogloss", "random_state": 42, "n_jobs": -1, "tree_method": "hist"}
    xgb_model = XGBClassifier(**final_params)
    xgb_model.fit(
        X_train, y_train,
        sample_weight=sample_weights,
        eval_set=[(X_test, y_test)],
        verbose=False,
    )

    # --- Calibration ---
    logger.info("Ehtimollik kalibration qilinmoqda...")
    calibrated = CalibratedClassifierCV(xgb_model, method="isotonic", cv=3)
    calibrated.fit(X_train, y_train, sample_weight=sample_weights)

    # --- Baholash ---
    y_pred = calibrated.predict(X_test)
    test_acc = accuracy_score(y_test, y_pred)

    report = classification_report(y_test, y_pred, target_names=le.classes_, output_dict=True)
    w_f1 = report["weighted avg"]["f1-score"]
    m_f1 = report["macro avg"]["f1-score"]

    logger.info(f"\n{'='*50}")
    logger.info(f"Test Accuracy  : {test_acc:.4f}  ({test_acc*100:.2f}%)")
    logger.info(f"Weighted F1    : {w_f1:.4f}")
    logger.info(f"Macro F1       : {m_f1:.4f}")
    logger.info(f"{'='*50}\n")

    # Eng yomon 10 kasallik
    classes = [(k, v) for k, v in report.items() if k not in ["accuracy", "macro avg", "weighted avg"]]
    classes.sort(key=lambda x: x[1]["f1-score"])
    logger.info("Eng yomon F1 li kasalliklar (pastki 10):")
    for cls, m in classes[:10]:
        logger.info(f"  {cls:<45} f1={m['f1-score']:.2f}")

    # --- Saqlash (avvalgi fayllar ustiga) ---
    logger.info("Modellar saqlanmoqda...")
    joblib.dump(calibrated, MODELS_DIR / "model.pkl")
    joblib.dump(le, MODELS_DIR / "label_encoder.pkl")
    joblib.dump(feature_names, MODELS_DIR / "feature_columns.pkl")

    importances = xgb_model.feature_importances_
    top_symptoms = get_important_symptoms(feature_names, importances)
    joblib.dump(top_symptoms, MODELS_DIR / "top_symptoms.pkl")

    # Optuna study ham saqlash
    joblib.dump(study, MODELS_DIR / "optuna_study.pkl")

    print("\n" + "="*50)
    print(f"  Test Accuracy : {test_acc*100:.2f}%")
    print(f"  Weighted F1   : {w_f1*100:.2f}%")
    print(f"  Macro F1      : {m_f1*100:.2f}%")
    print("="*50)
    print("model.pkl yangilandi!")


if __name__ == "__main__":
    train()

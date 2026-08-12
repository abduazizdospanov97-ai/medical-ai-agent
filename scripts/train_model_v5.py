"""
Model v5: Optuna 10 trial (tez) + class weighting + best params bilan final o'qitish.
Avvalgi model.pkl ustiga yozadi.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent.parent))

import numpy as np
import joblib
import optuna
from optuna.samplers import TPESampler
from sklearn.model_selection import train_test_split, StratifiedKFold
from sklearn.calibration import CalibratedClassifierCV
from sklearn.metrics import accuracy_score, classification_report, f1_score
from sklearn.utils.class_weight import compute_sample_weight
from sklearn.preprocessing import LabelEncoder
from xgboost import XGBClassifier
from loguru import logger

from ml.data_loader import load_and_analyze_data, prepare_features, get_important_symptoms

MODELS_DIR = Path(__file__).parent.parent / "models"
MODELS_DIR.mkdir(exist_ok=True)

N_TRIALS      = 3     # 3 trials for faster dev tuning
CV_FOLDS      = 3
OPTUNA_SAMPLE = 10000  # Kichik subsample — tez baholash


def load_data():
    df_diseases, _, _ = load_and_analyze_data()
    from ml.data_loader import load_severity_weights
    sev_map = load_severity_weights()
    X, y_raw, feature_names = prepare_features(df_diseases, sev_map)
    le = LabelEncoder()
    y = le.fit_transform(y_raw)
    return X, y, feature_names, le, sev_map


def objective(trial, X_sub, y_sub, sw_sub):
    params = {
        "n_estimators":      trial.suggest_int("n_estimators",      200, 600),
        "max_depth":         trial.suggest_int("max_depth",         5, 10),
        "learning_rate":     trial.suggest_float("learning_rate",   0.02, 0.15, log=True),
        "subsample":         trial.suggest_float("subsample",        0.6, 1.0),
        "colsample_bytree":  trial.suggest_float("colsample_bytree", 0.5, 1.0),
        "min_child_weight":  trial.suggest_int("min_child_weight",  1, 6),
        "gamma":             trial.suggest_float("gamma",            0.0, 0.3),
        "reg_alpha":         trial.suggest_float("reg_alpha",        0.0, 1.0),
        "reg_lambda":        trial.suggest_float("reg_lambda",       0.5, 2.5),
        "eval_metric": "mlogloss",
        "random_state": 42,
        "n_jobs": -1,
        "tree_method": "hist",
    }

    cv = StratifiedKFold(n_splits=CV_FOLDS, shuffle=True, random_state=42)
    fold_f1s = []
    for tr_idx, val_idx in cv.split(X_sub, y_sub):
        X_f, X_v = X_sub.iloc[tr_idx], X_sub.iloc[val_idx]
        y_f, y_v = y_sub[tr_idx], y_sub[val_idx]
        sw_f = sw_sub[tr_idx]
        model = XGBClassifier(**params)
        model.fit(X_f, y_f, sample_weight=sw_f, verbose=False)
        fold_f1s.append(f1_score(y_v, model.predict(X_v), average="macro"))
    return float(np.mean(fold_f1s))


def print_worst(report, n=10):
    classes = [(k, v) for k, v in report.items()
               if k not in ["accuracy", "macro avg", "weighted avg"]]
    classes.sort(key=lambda x: x[1]["f1-score"])
    print(f"\n--- Eng yomon F1 (pastki {n}) ---")
    print(f"{'Kasallik':<45} {'Prec':>6} {'Recall':>7} {'F1':>6} {'N':>6}")
    print("-" * 72)
    for cls, m in classes[:n]:
        print(f"{cls:<45} {m['precision']:>6.2f} {m['recall']:>7.2f} "
              f"{m['f1-score']:>6.2f} {int(m['support']):>6}")


def train():
    logger.info("Ma'lumotlar yuklanmoqda...")
    X, y, feature_names, le, severity_map = load_data()

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    logger.info(f"Train: {len(X_train)}, Test: {len(X_test)}")

    # class weighting
    sample_weights = compute_sample_weight("balanced", y_train)

    # Optuna subsample (tez baholash uchun)
    from sklearn.model_selection import StratifiedShuffleSplit
    sss = StratifiedShuffleSplit(n_splits=1, train_size=OPTUNA_SAMPLE, random_state=42)
    sub_idx, _ = next(sss.split(X_train, y_train))
    X_sub = X_train.iloc[sub_idx]
    y_sub = y_train[sub_idx]
    sw_sub = sample_weights[sub_idx]
    logger.info(f"Optuna subsample: {len(X_sub)} ta namuna")

    # Optuna tuning (F1-macro maximizatsiya)
    logger.info(f"Optuna {N_TRIALS} ta trial boshlandi (F1-macro optimizatsiya)...")
    optuna.logging.set_verbosity(optuna.logging.WARNING)
    study = optuna.create_study(
        direction="maximize",
        sampler=TPESampler(seed=42),
    )
    study.optimize(
        lambda trial: objective(trial, X_sub, y_sub, sw_sub),
        n_trials=N_TRIALS,
        show_progress_bar=True,
    )

    best_params = study.best_params
    logger.info(f"Eng yaxshi CV F1-macro: {study.best_value:.4f} ({study.best_value*100:.2f}%)")
    logger.info(f"Eng yaxshi params: {best_params}")

    # Final model — to'liq train set bilan
    logger.info("Final model o'qitilmoqda (to'liq train set + class weighting)...")
    final_params = {**best_params, "eval_metric": "mlogloss",
                    "random_state": 42, "n_jobs": -1, "tree_method": "hist"}
    xgb = XGBClassifier(**final_params)
    xgb.fit(X_train, y_train,
            sample_weight=sample_weights,
            eval_set=[(X_test, y_test)],
            verbose=50)

    # Calibration
    logger.info("Kalibration (isotonic, cv=3)...")
    calibrated = CalibratedClassifierCV(xgb, method="isotonic", cv=3)
    calibrated.fit(X_train, y_train, sample_weight=sample_weights)

    # Baholash
    y_pred = calibrated.predict(X_test)
    acc  = accuracy_score(y_test, y_pred)
    report = classification_report(y_test, y_pred, target_names=le.classes_, output_dict=True)
    w_f1 = report["weighted avg"]["f1-score"]
    m_f1 = report["macro avg"]["f1-score"]

    print("\n" + "=" * 55)
    print(f"  Test Accuracy      : {acc*100:.2f}%")
    print(f"  Weighted F1        : {w_f1*100:.2f}%")
    print(f"  Macro F1           : {m_f1*100:.2f}%")
    print(f"  Optuna best F1-cv  : {study.best_value*100:.2f}%")
    print("=" * 55)
    print_worst(report, n=10)

    # Saqlash
    logger.info("Modellar saqlanmoqda...")
    joblib.dump(calibrated,    MODELS_DIR / "model.pkl")
    joblib.dump(le,            MODELS_DIR / "label_encoder.pkl")
    joblib.dump(feature_names, MODELS_DIR / "feature_columns.pkl")
    joblib.dump(severity_map,  MODELS_DIR / "symptom_weights.pkl")
    top_symptoms = get_important_symptoms(feature_names, xgb.feature_importances_)
    joblib.dump(top_symptoms,  MODELS_DIR / "top_symptoms.pkl")
    joblib.dump(study,         MODELS_DIR / "optuna_study_v5.pkl")

    print("\nmodel.pkl muvaffaqiyatli yangilandi! ✅")
    print("Tekshirish: python check_accuracy.py")


if __name__ == "__main__":
    train()

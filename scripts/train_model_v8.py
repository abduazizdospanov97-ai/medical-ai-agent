"""
Model v8: Faqat XGBoost (early stopping bilan)
- Hajm: ~300 MB (avval 14 GB edi)
- Differential features saqlanadi
"""
import sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent.parent))

import numpy as np
import pandas as pd
import joblib
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, f1_score, classification_report
from sklearn.preprocessing import LabelEncoder
from xgboost import XGBClassifier
from loguru import logger
import time

from ml.data_loader import load_and_analyze_data, load_severity_weights

MODELS_DIR = Path(__file__).parent.parent / "models"
MODELS_DIR.mkdir(exist_ok=True)


def add_differential_features(df: pd.DataFrame) -> pd.DataFrame:
    new = {}
    def g(n): return df[n] if n in df.columns else pd.Series(0, index=df.index)

    sputum  = g('coughing up sputum')
    congest = g('congestion in chest')
    tight   = g('chest tightness')
    chills  = g('chills')
    fever   = g('fever')
    diff_br = g('difficulty breathing')
    drug    = g('drug abuse')
    alco    = g('abusing alcohol')
    hyst    = g('hysterical behavior')
    mem     = g('disturbance of memory')
    insomn  = g('insomnia')
    leg_w   = g('leg weakness')
    loss_s  = g('loss of sensation')
    pareth  = g('paresthesia')

    new['dx_lung_copd']        = ((congest > 0) & (tight > 0)).astype(int)
    new['dx_lung_bronchitis']  = ((diff_br > 0) & (congest > 0) & (tight == 0)).astype(int)
    new['dx_lung_asthma']      = ((sputum > 0) & (congest == 0)).astype(int)
    new['dx_lung_bronchospasm']= ((tight > 0) & (sputum == 0) & (congest == 0)).astype(int)
    new['dx_lung_pneumonia']   = ((chills > 0) & (fever > 0)).astype(int)
    new['dx_psych_schizo']     = ((hyst > 0) & (drug == 0)).astype(int)
    new['dx_psych_depression'] = ((mem > 0) & (alco > 0)).astype(int)
    new['dx_psych_personality']= ((drug > 0) & (alco == 0)).astype(int)
    new['dx_psych_marijuana']  = ((drug > 0) & (alco > 0) & (hyst == 0) & (mem == 0)).astype(int)
    new['dx_psych_insomnia_clean'] = ((insomn > 0) & (drug == 0) & (alco == 0)).astype(int)
    new['dx_spine_herniated']  = (leg_w > 0).astype(int)
    new['dx_spine_no_legweak_neuro'] = ((leg_w == 0) & ((loss_s > 0) | (pareth > 0))).astype(int)

    return pd.concat([df, pd.DataFrame(new, index=df.index)], axis=1)


def prepare(df, sev):
    target_col = df.columns[0]
    target = df[target_col].astype(str).str.strip()
    feature_cols = [c for c in df.columns if c != target_col]
    features = df[feature_cols].copy()
    for col in feature_cols:
        features[col] = pd.to_numeric(features[col], errors='coerce').fillna(0)
        if not col.startswith('dx_'):
            features[col] = (features[col] > 0).astype(int)
            weight = sev.get(col.strip().lower().replace(' ', '_'), 1)
            features[col] = features[col] * weight
        features[col] = features[col].astype(float)
    feature_names = [c.strip().lower().replace(' ', '_') for c in feature_cols]
    features.columns = feature_names
    return features, target, feature_names


def train():
    logger.info("=" * 60)
    logger.info("Model v8: XGBoost only (early stopping)")
    logger.info("=" * 60)

    df_raw, _, _ = load_and_analyze_data()
    sev = load_severity_weights()

    logger.info("Differential featuralar qo'shilmoqda...")
    df_raw = add_differential_features(df_raw)

    X, y_raw, feature_names = prepare(df_raw, sev)
    le = LabelEncoder()
    y = le.fit_transform(y_raw)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    logger.info(f"Train: {len(X_train):,} | Test: {len(X_test):,} | Features: {X_train.shape[1]}")

    CKPT    = MODELS_DIR / "_ckpt_xgb_v8.pkl"
    CKPT_V7 = MODELS_DIR / "_ckpt_xgb_v7.pkl"

    if CKPT.exists():
        logger.info("XGB v8 checkpoint yuklanmoqda...")
        xgb = joblib.load(CKPT)
    elif CKPT_V7.exists():
        logger.info("XGB v7 checkpoint yuklanmoqda (features bir xil)...")
        xgb = joblib.load(CKPT_V7)
    else:
        logger.info("XGBoost o'qitilmoqda (early stopping)...")
        t0 = time.time()
        xgb = XGBClassifier(
            n_estimators=1000, max_depth=8, learning_rate=0.05,
            subsample=0.85, colsample_bytree=0.7, min_child_weight=2,
            gamma=0.05, reg_alpha=0.3, reg_lambda=1.5,
            eval_metric='mlogloss', random_state=42, n_jobs=-1,
            tree_method='hist', verbosity=0,
            early_stopping_rounds=50,
        )
        xgb.fit(X_train, y_train, eval_set=[(X_test, y_test)], verbose=50)
        logger.info(f"XGB tugadi [{time.time()-t0:.0f}s] | Best iter: {xgb.best_iteration}")
        joblib.dump(xgb, CKPT)

    y_pred = xgb.predict(X_test)
    acc  = accuracy_score(y_test, y_pred)
    wf1  = f1_score(y_test, y_pred, average='weighted')
    mf1  = f1_score(y_test, y_pred, average='macro')

    OLD_F1 = {
        'skin pigmentation disorder': 0.38, 'skin polyp': 0.47,
        'personality disorder': 0.48,
        'chronic obstructive pulmonary disease (copd)': 0.60,
        'acute bronchospasm': 0.60, 'infectious gastroenteritis': 0.61,
        'degenerative disc disease': 0.62, 'noninfectious gastroenteritis': 0.64,
        'gallstone': 0.68, 'schizophrenia': 0.70, 'herniated disk': 0.74,
        'actinic keratosis': 0.74, 'spinal stenosis': 0.74,
        'temporary or benign blood in urine': 0.74, 'spondylosis': 0.75,
        'marijuana abuse': 0.75, 'acute bronchitis': 0.75,
        'pneumonia': 0.77, 'threatened pregnancy': 0.77,
        'asthma': 0.77, 'cholecystitis': 0.77, 'psoriasis': 0.78,
        'depression': 0.78,
    }

    report = classification_report(y_test, y_pred, target_names=le.classes_, output_dict=True)

    print("\n" + "=" * 60)
    print(f"  XGBoost Accuracy  : {acc*100:.2f}%  (avval: 87.36%)")
    print(f"  Weighted F1       : {wf1*100:.2f}%")
    print(f"  Macro F1          : {mf1*100:.2f}%")
    print("=" * 60)

    groups = {
        'LUNG' : ['chronic obstructive pulmonary disease (copd)',
                  'acute bronchitis', 'asthma', 'acute bronchospasm', 'pneumonia'],
        'PSYCH': ['personality disorder', 'schizophrenia', 'marijuana abuse', 'depression'],
        'SPINE': ['degenerative disc disease', 'herniated disk', 'spinal stenosis', 'spondylosis'],
        'SKIN' : ['skin pigmentation disorder', 'skin polyp', 'actinic keratosis', 'psoriasis'],
        'GI'   : ['infectious gastroenteritis', 'noninfectious gastroenteritis'],
    }

    print(f"\n{'Kasallik':<50} {'Eski':>5} {'Yangi':>6} {'Farq':>6}")
    print("-" * 70)
    for grp, diseases in groups.items():
        print(f"\n  [{grp}]")
        for d in diseases:
            if d in report:
                new_f1 = report[d]['f1-score']
                old_f1 = OLD_F1.get(d)
                if old_f1:
                    delta = new_f1 - old_f1
                    sign = '+' if delta >= 0 else ''
                    print(f"  {d:<50} {old_f1:>5.2f} {new_f1:>6.2f} {sign}{delta:>5.2f}")

    # Saqlash
    logger.info("Modellar saqlanmoqda...")
    joblib.dump(xgb,          MODELS_DIR / "model.pkl",          compress=3)
    joblib.dump(le,           MODELS_DIR / "label_encoder.pkl",  compress=3)
    joblib.dump(feature_names,MODELS_DIR / "feature_columns.pkl",compress=3)
    joblib.dump(sev,          MODELS_DIR / "symptom_weights.pkl",compress=3)

    size_mb = (MODELS_DIR / "model.pkl").stat().st_size // 1024 // 1024
    print(f"\nmodel.pkl saqlandi: {size_mb} MB  (compress=3)")
    print(f"Aniqlik: {acc*100:.2f}%")
    return acc


if __name__ == "__main__":
    train()

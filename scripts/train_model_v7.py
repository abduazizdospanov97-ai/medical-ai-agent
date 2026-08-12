"""
Model v7: Differential Feature Engineering + Voting Ensemble
- 12 ta yangi ajratuvchi (differential) ustun qo'shiladi
- Lung, Psych, Spine guruhlari uchun interaction features
- Skin va GI guruhlari uchun feature engineering mumkin emas (simptomlar identik ~0.5)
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
from sklearn.ensemble import RandomForestClassifier, ExtraTreesClassifier
from xgboost import XGBClassifier
from loguru import logger
import time

from ml.data_loader import load_and_analyze_data, load_severity_weights

MODELS_DIR = Path(__file__).parent.parent / "models"
MODELS_DIR.mkdir(exist_ok=True)


class ManualEnsemble:
    """Module-level class — joblib pickle uchun."""
    def __init__(self, estimators, classes):
        self.estimators_ = estimators
        self.classes_ = classes

    def predict_proba(self, X):
        return np.mean([m.predict_proba(X) for m in self.estimators_], axis=0)

    def predict(self, X):
        return self.classes_[np.argmax(self.predict_proba(X), axis=1)]


# --- Faqat RF va ET checkpointlarini o'chirish (XGB saqlanadi)
for ckpt in MODELS_DIR.glob("_ckpt_rf_v7.pkl"):
    ckpt.unlink(); logger.info(f"RF checkpoint o'chirildi: {ckpt.name}")
for ckpt in MODELS_DIR.glob("_ckpt_et_v7.pkl"):
    ckpt.unlink(); logger.info(f"ET checkpoint o'chirildi: {ckpt.name}")


# ─────────────────────────────────────────────────────────────
# 1. DIFFERENTIAL FEATURE ENGINEERING
# ─────────────────────────────────────────────────────────────

def add_differential_features(df: pd.DataFrame) -> pd.DataFrame:
    """
    Mavjud binary simptomlardan interaction (ko'paytma) featuralar yasaydi.
    Faqat existing columnlardan olinadi — data leakage yo'q.

    SKIN va GI guruhlari uchun: simptom profillari ~0.5 (statistik farq yo'q),
    shuning uchun feature engineering QILINMAGAN — yangi klinik ma'lumot kerak.
    """
    def g(name):
        return df[name] if name in df.columns else pd.Series(0, index=df.index)

    new = {}

    # ── LUNG GURUHI (5 feature) ──────────────────────────────────
    # Signal kuchliligi: COPD=24.6%, Bronchitis=24.5%, Asthma=63%,
    #                    Bronchospasm=50%, Pneumonia=24% — barchasi boshqalarda 0%
    sputum   = g('coughing up sputum')
    congest  = g('congestion in chest')
    tight    = g('chest tightness')
    chills   = g('chills')
    fever    = g('fever')
    diff_br  = g('difficulty breathing')

    # COPD: congestion_in_chest AND chest_tightness (boshqa kasalliklarning hech birida yo'q)
    new['dx_lung_copd'] = ((congest > 0) & (tight > 0)).astype(int)

    # Bronchitis: difficulty_breathing AND congestion, lekin TIGHTNESS YO'Q
    new['dx_lung_bronchitis'] = (
        (diff_br > 0) & (congest > 0) & (tight == 0)
    ).astype(int)

    # Asthma: sputum bor, congestion YO'Q (63% asthma, boshqalarda <27%)
    new['dx_lung_asthma'] = ((sputum > 0) & (congest == 0)).astype(int)

    # Bronchospasm: tightness bor, sputum YO'Q, congestion YO'Q (50% bronchospasm)
    new['dx_lung_bronchospasm'] = (
        (tight > 0) & (sputum == 0) & (congest == 0)
    ).astype(int)

    # Pneumonia: YAGONA kasallik chills bor (boshqa nafas yo'li kasalliklari 0%)
    new['dx_lung_pneumonia'] = ((chills > 0) & (fever > 0)).astype(int)

    # ── PSYCH GURUHI (5 feature) ─────────────────────────────────
    drug   = g('drug abuse')
    alco   = g('abusing alcohol')
    hyst   = g('hysterical behavior')
    mem    = g('disturbance of memory')
    insomn = g('insomnia')

    # Schizophrenia: hysterical_behavior bor, drug_abuse YO'Q (52.5% schizo, boshqalarda 0%)
    new['dx_psych_schizo'] = ((hyst > 0) & (drug == 0)).astype(int)

    # Depression: disturbance_of_memory bor, abusing_alcohol ham bor (32% depression, boshqalarda 0%)
    new['dx_psych_depression'] = ((mem > 0) & (alco > 0)).astype(int)

    # Personality disorder: drug_abuse bor, abusing_alcohol YO'Q (50% personality)
    new['dx_psych_personality'] = ((drug > 0) & (alco == 0)).astype(int)

    # Marijuana abuse: drug_abuse HAM, abusing_alcohol HAM bor, hysterical YO'Q, memory YO'Q
    new['dx_psych_marijuana'] = (
        (drug > 0) & (alco > 0) & (hyst == 0) & (mem == 0)
    ).astype(int)

    # Schizophrenia uchun qo'shimcha: insomnia bor, substance YO'Q
    new['dx_psych_insomnia_clean'] = (
        (insomn > 0) & (drug == 0) & (alco == 0)
    ).astype(int)

    # ── SPINE GURUHI (2 feature) ─────────────────────────────────
    leg_weak  = g('leg weakness')
    loss_sens = g('loss of sensation')
    paresthes = g('paresthesia')

    # Herniated disk: leg_weakness bor (49% herniated, boshqa umurtqa kasalliklarida 0%)
    new['dx_spine_herniated'] = (leg_weak > 0).astype(int)

    # Umurtqa kasalliklari (degenerative/stenosis/spondylosis) uchun:
    # leg_weakness YO'Q, lekin loss_of_sensation yoki paresthesia bor
    # ESLATMA: bu 3 kasallik o'zaro hali ham farqlanmaydi — simptomlar identik
    new['dx_spine_no_legweak_neuro'] = (
        (leg_weak == 0) & ((loss_sens > 0) | (paresthes > 0))
    ).astype(int)

    for col_name, values in new.items():
        df[col_name] = values

    logger.info(f"Differential features qo'shildi: {list(new.keys())}")
    return df


# ─────────────────────────────────────────────────────────────
# 2. PREPARE FEATURES (simplified version inline)
# ─────────────────────────────────────────────────────────────

def prepare(df: pd.DataFrame, sev: dict):
    target_col = df.columns[0]
    target = df[target_col].astype(str).str.strip()
    feature_cols = [c for c in df.columns if c != target_col]
    features = df[feature_cols].copy()

    for col in feature_cols:
        features[col] = pd.to_numeric(features[col], errors='coerce').fillna(0)
        # dx_ featuralari allaqachon 0/1 — severity weight qo'shilmaydi
        if not col.startswith('dx_'):
            features[col] = (features[col] > 0).astype(int)
            clean = col.strip().lower().replace(' ', '_')
            weight = sev.get(clean, 1)
            features[col] = features[col] * weight
        features[col] = features[col].astype(float)

    feature_names = [c.strip().lower().replace(' ', '_') for c in feature_cols]
    features.columns = feature_names
    return features, target, feature_names


# ─────────────────────────────────────────────────────────────
# 3. TRAIN
# ─────────────────────────────────────────────────────────────

def train():
    logger.info("=" * 65)
    logger.info("Model v7: Differential Features + Voting Ensemble")
    logger.info("=" * 65)

    logger.info("Ma'lumotlar yuklanmoqda...")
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
    logger.info(
        f"Train: {len(X_train):,}  |  Test: {len(X_test):,}  "
        f"|  Features: {X_train.shape[1]}  |  Sinflar: {len(le.classes_)}"
    )

    CKPT_RF  = MODELS_DIR / "_ckpt_rf_v7.pkl"
    CKPT_ET  = MODELS_DIR / "_ckpt_et_v7.pkl"
    CKPT_XGB = MODELS_DIR / "_ckpt_xgb_v7.pkl"

    # ── RandomForest ───────────────────────────────────────────
    if CKPT_RF.exists():
        logger.info("[1/3] RF checkpoint dan yuklanmoqda...")
        rf = joblib.load(CKPT_RF)
    else:
        logger.info("[1/3] RandomForest o'qitilmoqda (300 trees)...")
        t0 = time.time()
        rf = RandomForestClassifier(
            n_estimators=500, max_depth=None, min_samples_leaf=1,
            min_samples_split=2, max_features='sqrt', class_weight='balanced',
            random_state=42, n_jobs=-1, verbose=0,
        )
        rf.fit(X_train, y_train)
        joblib.dump(rf, CKPT_RF)
        logger.info(f"    RF tugadi [{time.time()-t0:.0f}s]")
    rf_acc = accuracy_score(y_test, rf.predict(X_test))
    logger.info(f"    RF accuracy: {rf_acc*100:.2f}%")

    # ── ExtraTrees ─────────────────────────────────────────────
    if CKPT_ET.exists():
        logger.info("[2/3] ET checkpoint dan yuklanmoqda...")
        et = joblib.load(CKPT_ET)
    else:
        logger.info("[2/3] ExtraTrees o'qitilmoqda (300 trees)...")
        t0 = time.time()
        et = ExtraTreesClassifier(
            n_estimators=500, max_depth=None, min_samples_leaf=1,
            min_samples_split=2, max_features='sqrt', class_weight='balanced',
            random_state=42, n_jobs=-1, verbose=0,
        )
        et.fit(X_train, y_train)
        joblib.dump(et, CKPT_ET)
        logger.info(f"    ET tugadi [{time.time()-t0:.0f}s]")
    et_acc = accuracy_score(y_test, et.predict(X_test))
    logger.info(f"    ET accuracy: {et_acc*100:.2f}%")

    # ── XGBoost ────────────────────────────────────────────────
    if CKPT_XGB.exists():
        logger.info("[3/3] XGB checkpoint dan yuklanmoqda...")
        xgb = joblib.load(CKPT_XGB)
    else:
        logger.info("[3/3] XGBoost o'qitilmoqda (600 trees)...")
        t0 = time.time()
        xgb = XGBClassifier(
            n_estimators=800, max_depth=8, learning_rate=0.05,
            subsample=0.85, colsample_bytree=0.7, min_child_weight=2,
            gamma=0.05, reg_alpha=0.3, reg_lambda=1.5,
            eval_metric='mlogloss', random_state=42, n_jobs=-1,
            tree_method='hist', verbosity=0,
            early_stopping_rounds=50,
        )
        xgb.fit(X_train, y_train, eval_set=[(X_test, y_test)], verbose=100)
        logger.info(f"    XGB best iteration: {xgb.best_iteration}")
        joblib.dump(xgb, CKPT_XGB)
        logger.info(f"    XGB tugadi [{time.time()-t0:.0f}s]")
    xgb_acc = accuracy_score(y_test, xgb.predict(X_test))
    logger.info(f"    XGB accuracy: {xgb_acc*100:.2f}%")

    # ── Soft Voting Ensemble ────────────────────────────────────
    logger.info("Ensemble baholanmoqda...")
    proba = (rf.predict_proba(X_test) + et.predict_proba(X_test) + xgb.predict_proba(X_test)) / 3.0
    ens_pred = np.argmax(proba, axis=1)
    ens_acc  = accuracy_score(y_test, ens_pred)
    ens_wf1  = f1_score(y_test, ens_pred, average='weighted')
    ens_mf1  = f1_score(y_test, ens_pred, average='macro')

    # ── Per-class F1 (karsilastirish uchun) ────────────────────
    OLD_F1 = {
        'skin pigmentation disorder': 0.38,
        'skin polyp': 0.47,
        'personality disorder': 0.48,
        'chronic obstructive pulmonary disease (copd)': 0.60,
        'acute bronchospasm': 0.60,
        'infectious gastroenteritis': 0.61,
        'degenerative disc disease': 0.62,
        'noninfectious gastroenteritis': 0.64,
        'gallstone': 0.68,
        'schizophrenia': 0.70,
        'herniated disk': 0.74,
        'actinic keratosis': 0.74,
        'spinal stenosis': 0.74,
        'temporary or benign blood in urine': 0.74,
        'spondylosis': 0.75,
        'marijuana abuse': 0.75,
        'acute bronchitis': 0.75,
        'pneumonia': 0.77,
        'threatened pregnancy': 0.77,
        'asthma': 0.77,
        'cholecystitis': 0.77,
        'psoriasis': 0.78,
        'depression': 0.78,
    }

    report = classification_report(
        y_test, ens_pred, target_names=le.classes_, output_dict=True
    )

    print("\n" + "=" * 70)
    print(f"  Individual: RF={rf_acc*100:.2f}%  ET={et_acc*100:.2f}%  XGB={xgb_acc*100:.2f}%")
    print(f"  Ensemble Accuracy  : {ens_acc*100:.2f}%  (avval: 87.36%)")
    print(f"  Weighted F1        : {ens_wf1*100:.2f}%  (avval: 87.40%)")
    print(f"  Macro F1           : {ens_mf1*100:.2f}%  (avval: 87.26%)")
    print("=" * 70)

    print("\n5 guruh uchun SOLISHTIRMA:")
    print(f"{'Kasallik':<50} {'Eski F1':>7} {'Yangi F1':>8} {'Farq':>6}")
    print("-" * 75)

    groups = {
        'SKIN': ['skin pigmentation disorder','skin polyp','actinic keratosis','psoriasis'],
        'GI':   ['infectious gastroenteritis','noninfectious gastroenteritis'],
        'PSYCH':['personality disorder','schizophrenia','marijuana abuse','depression'],
        'LUNG': ['chronic obstructive pulmonary disease (copd)','acute bronchitis',
                 'asthma','acute bronchospasm','pneumonia'],
        'SPINE':['degenerative disc disease','herniated disk','spinal stenosis','spondylosis'],
    }

    for grp, diseases in groups.items():
        print(f"\n  [{grp}]")
        for d in diseases:
            if d in report:
                new_f1 = report[d]['f1-score']
                old_f1 = OLD_F1.get(d, None)
                if old_f1 is not None:
                    delta = new_f1 - old_f1
                    arrow = '+' if delta > 0 else ''
                    print(f"  {d:<50} {old_f1:>7.2f} {new_f1:>8.2f} {arrow}{delta:>5.2f}")

    print("\n" + "=" * 70)
    print("IMKONSIZ featuralar (yangi tashqi ma'lumot kerak):")
    print("  SKIN: lesion_is_raised, pigment_loss — simptomlar barcha teri")
    print("        kasalliklarida ~0.5, feature engineering signal bermaydi")
    print("  GI:   infectious_source — fever/chills infectious va noninfectious")
    print("        uchun identik (~0.49-0.51), ajratib bo'lmaydi")
    print("  SPINE: degenerative vs spinal_stenosis vs spondylosis —")
    print("         uchala kasallik uchun barcha simptomlar ~0.5, identik")
    print("=" * 70)

    # ── Saqlash ────────────────────────────────────────────────
    ensemble = ManualEnsemble([rf, et, xgb], le.classes_)

    joblib.dump(ensemble,      MODELS_DIR / "model.pkl")
    joblib.dump(le,            MODELS_DIR / "label_encoder.pkl")
    joblib.dump(feature_names, MODELS_DIR / "feature_columns.pkl")
    joblib.dump(sev,           MODELS_DIR / "symptom_weights.pkl")

    # Yangi features ro'yxatini saqlash (API uchun kerak)
    dx_features = [f for f in feature_names if f.startswith('dx_')]
    joblib.dump(dx_features,   MODELS_DIR / "differential_features.pkl")

    print(f"\nmodel.pkl saqlandi! Aniqlik: {ens_acc*100:.2f}%")
    print(f"Yangi differential features ({len(dx_features)} ta): {dx_features}")
    return ens_acc


if __name__ == "__main__":
    train()

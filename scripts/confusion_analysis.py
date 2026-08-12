"""
Yomon F1 li kasalliklar qaysi bilan chalkashayotganini korsatadi.
"""
import sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent.parent))

import joblib
import numpy as np
from sklearn.model_selection import train_test_split
from ml.data_loader import load_and_analyze_data, prepare_features, load_severity_weights

MODELS_DIR = Path(__file__).parent.parent / "models"
model    = joblib.load(MODELS_DIR / "model.pkl")
le       = joblib.load(MODELS_DIR / "label_encoder.pkl")
feat_col = joblib.load(MODELS_DIR / "feature_columns.pkl")
sev      = joblib.load(MODELS_DIR / "symptom_weights.pkl")

df, _, _ = load_and_analyze_data()
X, y_raw, _ = prepare_features(df, sev)
X = X[feat_col]
y = le.transform(y_raw)

_, X_test, _, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

y_pred = np.argmax(model.predict_proba(X_test), axis=1)

# F1 < 0.80 kasalliklar ro'yxati (indexlar)
from sklearn.metrics import f1_score, classification_report
report = classification_report(y_test, y_pred, target_names=le.classes_, output_dict=True)
bad_classes = [
    (cls, v["f1-score"])
    for cls, v in report.items()
    if cls not in ("accuracy", "macro avg", "weighted avg") and v["f1-score"] < 0.80
]
bad_classes.sort(key=lambda x: x[1])

print(f"\n{'='*70}")
print("CHALKASHISH TAHLILI — F1 < 0.80 kasalliklar")
print(f"{'='*70}")

for cls_name, f1 in bad_classes:
    cls_idx = list(le.classes_).index(cls_name)
    mask = y_test == cls_idx
    preds_for_cls = y_pred[mask]

    unique, counts = np.unique(preds_for_cls, return_counts=True)
    total = mask.sum()
    correct = (preds_for_cls == cls_idx).sum()

    print(f"\n[F1={f1:.2f}] {cls_name}  (N={total}, To'g'ri={correct})")
    confused = [(le.classes_[u], c) for u, c in zip(unique, counts) if u != cls_idx]
    confused.sort(key=lambda x: -x[1])
    for name, cnt in confused[:5]:
        print(f"    → {name:<45} {cnt:>4} marta ({cnt/total*100:.1f}%)")

print(f"\n{'='*70}")

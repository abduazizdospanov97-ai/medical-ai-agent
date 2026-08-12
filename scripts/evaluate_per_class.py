"""
Mavjud model.pkl ni yuklab, har bir kasallik F1 ko'rsatkichini chiqaradi.
Qayta o'qitmasdan ishlaydi.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent.parent))

import joblib
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, accuracy_score, f1_score

from ml.data_loader import load_and_analyze_data, prepare_features, load_severity_weights

MODELS_DIR = Path(__file__).parent.parent / "models"

print("Yuklanmoqda...")
model    = joblib.load(MODELS_DIR / "model.pkl")
le       = joblib.load(MODELS_DIR / "label_encoder.pkl")
feat_col = joblib.load(MODELS_DIR / "feature_columns.pkl")
sev      = joblib.load(MODELS_DIR / "symptom_weights.pkl")

df, _, _ = load_and_analyze_data()
X, y_raw, _ = prepare_features(df, sev)
X = X[feat_col]

y = le.transform(y_raw)

_, X_test, _, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)

print("Baholanmoqda...")
y_pred = np.argmax(model.predict_proba(X_test), axis=1)

acc   = accuracy_score(y_test, y_pred)
wf1   = f1_score(y_test, y_pred, average="weighted")
mf1   = f1_score(y_test, y_pred, average="macro")

print(f"\n{'='*65}")
print(f"  Umumiy Accuracy    : {acc*100:.2f}%")
print(f"  Weighted F1        : {wf1*100:.2f}%")
print(f"  Macro F1           : {mf1*100:.2f}%")
print(f"{'='*65}")

report = classification_report(
    y_test, y_pred, target_names=le.classes_, output_dict=True
)

rows = [
    (cls, v["f1-score"], v["precision"], v["recall"], int(v["support"]))
    for cls, v in report.items()
    if cls not in ("accuracy", "macro avg", "weighted avg")
]
rows.sort(key=lambda x: x[1])

print(f"\n{'Kasallik':<45} {'F1':>6} {'Prec':>6} {'Recall':>7} {'N':>5}")
print("-" * 72)
for cls, f1, prec, rec, n in rows:
    flag = " <<<" if f1 < 0.80 else ""
    print(f"{cls:<45} {f1:>6.2f} {prec:>6.2f} {rec:>7.2f} {n:>5}{flag}")

bad = [(cls, f1, n) for cls, f1, *_, n in rows if f1 < 0.80]
print(f"\n{'='*65}")
print(f"  F1 < 0.80 bo'lgan kasalliklar: {len(bad)} ta")
for cls, f1, n in bad:
    print(f"    {cls:<45} F1={f1:.2f}  N={n}")
print(f"{'='*65}")

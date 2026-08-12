"""
ML modelini o'qitish skripti.
Ishlatish: python scripts/train_model.py
"""
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from ml.trainer import train_model

if __name__ == "__main__":
    print("=" * 60)
    print("TIBBIY AI MODEL O'QITISH")
    print("=" * 60)

    results = train_model()

    print("\n" + "=" * 60)
    print("O'QITISH YAKUNLANDI!")
    print("=" * 60)
    print(f"[OK] CV Accuracy:   {results['cv_accuracy_mean']:.2%} +/- {results['cv_accuracy_std']:.2%}")
    print(f"[OK] Test Accuracy: {results['test_accuracy']:.2%}")
    print(f"[+]  Kasalliklar:   {results['num_diseases']} ta")
    print(f"[+]  Featurelar:    {results['num_features']} ta")
    print(f"[+]  Namunalar:     {results['num_samples']} ta")
    print("\nModel fayllari saqlandi:")
    print("  models/model.pkl")
    print("  models/label_encoder.pkl")
    print("  models/feature_columns.pkl")
    print("  models/top_symptoms.pkl")

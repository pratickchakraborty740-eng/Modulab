"""
Machine-learning service using scikit-learn.

This is the genuine server-side ML path: models are fitted on dataset rows,
accuracy is reported on a held-out split, and explanations come from the fitted
estimator (decision path, feature importances) rather than being invented.
"""
from __future__ import annotations

import threading
import uuid

import numpy as np
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split

from ..core.dataset import generate_dataset

FEATURE_NAMES = ["SNR (dB)", "Noise Level", "BER_BPSK", "BER_QPSK", "BER_16QAM", "BER_64QAM", "Target BER"]
NOISE_CODE = {"LOW": 0, "MEDIUM": 1, "HIGH": 2}


def row_to_features(row: dict) -> list[float]:
    """
    BERs span many orders of magnitude, so they enter the model as log10 values.
    A threshold like "BER < 1e-4" then becomes a split on the exponent.
    Must stay identical to the frontend's ml/features.ts encoding.
    """
    def lg(v: float) -> float:
        return float(np.log10(max(v, 1e-12)))

    return [
        float(row["snr"]),
        float(NOISE_CODE.get(row["noise"], 0)),
        lg(row["ber_bpsk"]), lg(row["ber_qpsk"]),
        lg(row["ber_16qam"]), lg(row["ber_64qam"]),
        lg(row["target_ber"]),
    ]


class ModelStore:
    """In-process registry of fitted models, keyed by id. Thread-safe."""

    def __init__(self) -> None:
        self._models: dict[str, dict] = {}
        self._lock = threading.Lock()

    def put(self, record: dict) -> str:
        model_id = uuid.uuid4().hex[:12]
        with self._lock:
            self._models[model_id] = record
        return model_id

    def get(self, model_id: str) -> dict | None:
        with self._lock:
            return self._models.get(model_id)

    def list(self, owner_id: int) -> list[dict]:
        with self._lock:
            return [{"model_id": k, "algorithm": v["algorithm"], "accuracy": v["accuracy"],
                     "train_size": v["train_size"], "test_size": v["test_size"]}
                    for k, v in self._models.items() if v["owner_id"] == owner_id]


STORE = ModelStore()


def train_model(owner_id: int, algorithm: str = "decision_tree", samples: int = 400, snr_min: float = 0.0,
                snr_max: float = 30.0, target_ber: float = 1e-3, mode: str = "THEORETICAL",
                max_depth: int = 6, n_estimators: int = 50, seed: int = 42) -> dict:
    rows = generate_dataset(samples, snr_min, snr_max, target_ber, mode=mode, seed=seed)

    X = np.array([row_to_features(r) for r in rows], dtype=float)
    y = np.array([r["best_modulation"] for r in rows])

    # Stratify only when every class has at least two members.
    _, counts = np.unique(y, return_counts=True)
    stratify = y if counts.min() >= 2 else None

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.25, random_state=seed, stratify=stratify
    )

    if algorithm == "random_forest":
        model = RandomForestClassifier(n_estimators=n_estimators, max_depth=max_depth, random_state=seed)
    else:
        model = DecisionTreeClassifier(max_depth=max_depth, random_state=seed)

    model.fit(X_train, y_train)
    accuracy = float(model.score(X_test, y_test))  # measured on unseen data only

    record = {
        "owner_id": owner_id,
        "algorithm": algorithm,
        "model": model,
        "accuracy": accuracy,
        "train_size": int(len(X_train)),
        "test_size": int(len(X_test)),
        "target_ber": target_ber,
        "classes": [str(c) for c in model.classes_],
        "feature_importances": [float(v) for v in model.feature_importances_],
        "depth": int(model.get_depth()) if algorithm == "decision_tree" else None,
        "leaves": int(model.get_n_leaves()) if algorithm == "decision_tree" else None,
        "n_estimators": n_estimators if algorithm == "random_forest" else None,
    }
    model_id = STORE.put(record)

    return {
        "model_id": model_id,
        "algorithm": algorithm,
        "accuracy": accuracy,
        "train_size": record["train_size"],
        "test_size": record["test_size"],
        "classes": record["classes"],
        "feature_names": FEATURE_NAMES,
        "feature_importances": record["feature_importances"],
        "depth": record["depth"],
        "leaves": record["leaves"],
        "dataset_rows": len(rows),
        "dataset_mode": mode,
    }


def _decision_path(model: DecisionTreeClassifier, x: np.ndarray) -> list[dict]:
    """Reads the actual comparisons the fitted tree performed on this sample."""
    tree = model.tree_
    node = 0
    steps: list[dict] = []

    while tree.children_left[node] != tree.children_right[node]:  # not a leaf
        feature = int(tree.feature[node])
        threshold = float(tree.threshold[node])
        went_left = bool(x[feature] <= threshold)
        steps.append({
            "feature_index": feature,
            "feature_name": FEATURE_NAMES[feature],
            "threshold": threshold,
            "value": float(x[feature]),
            "went_left": went_left,
        })
        node = int(tree.children_left[node]) if went_left else int(tree.children_right[node])

    return steps


def predict(model_id: str, row: dict, owner_id: int) -> dict:
    record = STORE.get(model_id)
    if record is None or record["owner_id"] != owner_id:
        raise KeyError(model_id)

    model = record["model"]
    x = np.array(row_to_features(row), dtype=float)
    label = str(model.predict(x.reshape(1, -1))[0])
    proba = model.predict_proba(x.reshape(1, -1))[0]

    result = {
        "model_id": model_id,
        "algorithm": record["algorithm"],
        "prediction": label,
        # Confidence is a real quantity: leaf class proportion for a tree,
        # averaged vote proportion for a forest.
        "confidence": float(proba.max()),
        "class_probabilities": {str(c): float(p) for c, p in zip(model.classes_, proba)},
        "features": {name: float(v) for name, v in zip(FEATURE_NAMES, x)},
        "model_accuracy": record["accuracy"],
        "decision_path": None,
    }

    if record["algorithm"] == "decision_tree":
        result["decision_path"] = _decision_path(model, x)

    return result

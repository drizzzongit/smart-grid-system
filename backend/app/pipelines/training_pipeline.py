import numpy as np
import pandas as pd
from typing import Dict, Any, List, Tuple, Optional
from loguru import logger

from sklearn.tree import DecisionTreeRegressor
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_squared_error, mean_absolute_error, r2_score
import xgboost as xgb
import lightgbm as lgb

import tensorflow as tf
from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import LSTM, Dense, Dropout, BatchNormalization
from tensorflow.keras.callbacks import EarlyStopping, ReduceLROnPlateau
from tensorflow.keras.optimizers import Adam

from app.pipelines.feature_engineering import create_lstm_sequences

# ── Metric Helpers ────────────────────────────────────────────────────────────

def mape(y_true: np.ndarray, y_pred: np.ndarray) -> float:
    mask = y_true != 0
    return float(np.mean(np.abs((y_true[mask] - y_pred[mask]) / y_true[mask])) * 100)


def compute_metrics(y_true: np.ndarray, y_pred: np.ndarray) -> Dict[str, float]:
    rmse = float(np.sqrt(mean_squared_error(y_true, y_pred)))
    mae = float(mean_absolute_error(y_true, y_pred))
    mape_val = mape(y_true, y_pred)
    r2 = float(r2_score(y_true, y_pred))
    return {"rmse": round(rmse, 4), "mae": round(mae, 4), "mape": round(mape_val, 4), "r2": round(r2, 4)}


# ── Individual Model Trainers ─────────────────────────────────────────────────

def train_decision_tree(
    X_train: np.ndarray, y_train: np.ndarray,
    X_test: np.ndarray, y_test: np.ndarray,
) -> Tuple[Any, Dict[str, float]]:
    logger.info("Training Decision Tree...")
    model = DecisionTreeRegressor(
        max_depth=10,
        min_samples_split=5,
        min_samples_leaf=3,
        random_state=42,
    )
    model.fit(X_train, y_train)
    y_pred = model.predict(X_test)
    metrics = compute_metrics(y_test, y_pred)
    logger.info(f"DT metrics: {metrics}")
    return model, metrics


def train_random_forest(
    X_train: np.ndarray, y_train: np.ndarray,
    X_test: np.ndarray, y_test: np.ndarray,
) -> Tuple[Any, Dict[str, float]]:
    logger.info("Training Random Forest...")
    model = RandomForestRegressor(
        n_estimators=100,
        max_depth=12,
        min_samples_split=5,
        min_samples_leaf=2,
        n_jobs=-1,
        random_state=42,
    )
    model.fit(X_train, y_train)
    y_pred = model.predict(X_test)
    metrics = compute_metrics(y_test, y_pred)
    logger.info(f"RF metrics: {metrics}")
    return model, metrics


def train_xgboost(
    X_train: np.ndarray, y_train: np.ndarray,
    X_test: np.ndarray, y_test: np.ndarray,
) -> Tuple[Any, Dict[str, float]]:
    logger.info("Training XGBoost...")
    model = xgb.XGBRegressor(
        n_estimators=200,
        max_depth=6,
        learning_rate=0.05,
        subsample=0.8,
        colsample_bytree=0.8,
        reg_alpha=0.1,
        reg_lambda=1.0,
        random_state=42,
        verbosity=0,
    )
    model.fit(
        X_train, y_train,
        eval_set=[(X_test, y_test)],
        verbose=False,
    )
    y_pred = model.predict(X_test)
    metrics = compute_metrics(y_test, y_pred)
    logger.info(f"XGB metrics: {metrics}")
    return model, metrics


def train_lightgbm(
    X_train: np.ndarray, y_train: np.ndarray,
    X_test: np.ndarray, y_test: np.ndarray,
) -> Tuple[Any, Dict[str, float]]:
    logger.info("Training LightGBM...")
    model = lgb.LGBMRegressor(
        n_estimators=200,
        max_depth=6,
        learning_rate=0.05,
        num_leaves=31,
        subsample=0.8,
        colsample_bytree=0.8,
        reg_alpha=0.1,
        reg_lambda=1.0,
        random_state=42,
        verbose=-1,
    )
    model.fit(
        X_train, y_train,
        eval_set=[(X_test, y_test)],
    )
    y_pred = model.predict(X_test)
    metrics = compute_metrics(y_test, y_pred)
    logger.info(f"LGB metrics: {metrics}")
    return model, metrics


def build_lstm_model(seq_len: int, n_features: int) -> tf.keras.Model:
    """Build an LSTM model for time-series regression."""
    model = Sequential([
        LSTM(128, input_shape=(seq_len, n_features), return_sequences=True),
        BatchNormalization(),
        Dropout(0.2),
        LSTM(64, return_sequences=False),
        BatchNormalization(),
        Dropout(0.2),
        Dense(32, activation="relu"),
        Dense(1),
    ])
    model.compile(optimizer=Adam(learning_rate=0.001), loss="huber", metrics=["mae"])
    return model


class LSTMWrapper:
    """Pickle-friendly wrapper for Keras LSTM that exposes sklearn-like predict()."""

    def __init__(self, model: tf.keras.Model, seq_len: int):
        self.model = model
        self.seq_len = seq_len
        self._weights = None

    def predict(self, X: np.ndarray) -> np.ndarray:
        """
        X can be either:
        - 3D (already sequenced): (n, seq_len, features)
        - 2D: we create a single-step sequence by repeating
        """
        if X.ndim == 2:
            # Pad to sequence: replicate along time axis
            X_seq = np.tile(X[:, np.newaxis, :], (1, self.seq_len, 1))
        else:
            X_seq = X
        return self.model.predict(X_seq, verbose=0).flatten()

    def __getstate__(self):
        import tempfile, os
        with tempfile.NamedTemporaryFile(suffix=".weights.h5", delete=False) as f:
            tmp_path = f.name
        self.model.save_weights(tmp_path)
        with open(tmp_path, "rb") as f:
            weights_bytes = f.read()
        os.unlink(tmp_path)
        state = {
            "seq_len": self.seq_len,
            "weights_bytes": weights_bytes,
            "model_config": self.model.get_config(),
        }
        return state

    def __setstate__(self, state):
        import tempfile, os
        self.seq_len = state["seq_len"]
        model = tf.keras.Sequential.from_config(state["model_config"])
        model.compile(optimizer=Adam(learning_rate=0.001), loss="huber", metrics=["mae"])
        with tempfile.NamedTemporaryFile(suffix=".weights.h5", delete=False) as f:
            tmp_path = f.name
            f.write(state["weights_bytes"])
        model.load_weights(tmp_path)
        os.unlink(tmp_path)
        self.model = model


def train_lstm(
    X_train: np.ndarray, y_train: np.ndarray,
    X_test: np.ndarray, y_test: np.ndarray,
    epochs: int = 10,
    seq_len: int = 7,
) -> Tuple[LSTMWrapper, Dict[str, float]]:
    logger.info(f"Training LSTM (epochs={epochs}, seq_len={seq_len})...")
    n_features = X_train.shape[1]

    X_train_seq, y_train_seq = create_lstm_sequences(X_train, y_train, seq_len)
    X_test_seq, y_test_seq = create_lstm_sequences(X_test, y_test, seq_len)

    if len(X_train_seq) == 0:
        raise ValueError(f"Not enough training samples for LSTM with seq_len={seq_len}.")

    model = build_lstm_model(seq_len, n_features)

    callbacks = [
        EarlyStopping(patience=5, restore_best_weights=True, monitor="val_loss"),
        ReduceLROnPlateau(factor=0.5, patience=3, min_lr=1e-6),
    ]

    model.fit(
        X_train_seq, y_train_seq,
        epochs=epochs,
        batch_size=32,
        validation_data=(X_test_seq, y_test_seq),
        callbacks=callbacks,
        verbose=0,
    )

    y_pred = model.predict(X_test_seq, verbose=0).flatten()
    metrics = compute_metrics(y_test_seq, y_pred)
    logger.info(f"LSTM metrics: {metrics}")

    wrapper = LSTMWrapper(model, seq_len)
    return wrapper, metrics


class HybridModel:
    """
    Hybrid model: LSTM feature extractor + XGBoost/LightGBM regressor.
    The LSTM generates intermediate predictions which are combined with
    original features to train a gradient boosting model.
    """

    def __init__(self, lstm_wrapper: LSTMWrapper, booster: Any, seq_len: int):
        self.lstm_wrapper = lstm_wrapper
        self.booster = booster
        self.seq_len = seq_len

    def predict(self, X: np.ndarray) -> np.ndarray:
        lstm_preds = self.lstm_wrapper.predict(X).reshape(-1, 1)
        X_combined = np.hstack([X, lstm_preds])
        return self.booster.predict(X_combined)


def train_hybrid(
    X_train: np.ndarray, y_train: np.ndarray,
    X_test: np.ndarray, y_test: np.ndarray,
    lstm_wrapper: LSTMWrapper,
    epochs: int = 10,
) -> Tuple[HybridModel, Dict[str, float]]:
    logger.info("Training Hybrid (LSTM + LightGBM)...")

    # Generate LSTM predictions as additional feature
    lstm_train_preds = lstm_wrapper.predict(X_train).reshape(-1, 1)
    lstm_test_preds = lstm_wrapper.predict(X_test).reshape(-1, 1)

    X_train_hybrid = np.hstack([X_train, lstm_train_preds])
    X_test_hybrid = np.hstack([X_test, lstm_test_preds])

    booster = lgb.LGBMRegressor(
        n_estimators=200,
        max_depth=6,
        learning_rate=0.05,
        num_leaves=31,
        random_state=42,
        verbose=-1,
    )
    booster.fit(X_train_hybrid, y_train, eval_set=[(X_test_hybrid, y_test)])
    y_pred = booster.predict(X_test_hybrid)
    metrics = compute_metrics(y_test, y_pred)
    logger.info(f"Hybrid metrics: {metrics}")

    hybrid = HybridModel(lstm_wrapper, booster, lstm_wrapper.seq_len)
    return hybrid, metrics


# ── Main Training Orchestrator ────────────────────────────────────────────────

def select_best_model(all_metrics: Dict[str, Dict[str, float]]) -> str:
    """Select best model based on lowest RMSE and highest R²."""
    best_name = None
    best_score = float("inf")
    for name, metrics in all_metrics.items():
        # Combined score: normalized RMSE minus R²
        score = metrics.get("rmse", 1e9) - metrics.get("r2", 0) * 100
        if score < best_score:
            best_score = score
            best_name = name
    return best_name or "xgboost"


def compute_feature_importance(
    models: Dict[str, Any],
    feature_cols: List[str],
) -> Dict[str, Any]:
    """Extract feature importance from tree-based models."""
    importances = {}
    for name in ["xgboost", "lightgbm", "random_forest", "decision_tree"]:
        model = models.get(name)
        if model is None:
            continue
        try:
            fi = model.feature_importances_
            if len(fi) == len(feature_cols):
                importances[name] = dict(zip(feature_cols, fi.tolist()))
        except AttributeError:
            pass
    return importances


def run_training_pipeline(
    X_train: np.ndarray, X_test: np.ndarray,
    y_train: np.ndarray, y_test: np.ndarray,
    feature_cols: List[str],
    epochs: int = 10,
) -> Tuple[Dict[str, Any], Dict[str, Dict[str, float]], Dict[str, Any]]:
    """
    Train all models. Returns:
        - models dict
        - metrics dict
        - feature_importance dict
    """
    models = {}
    metrics = {}

    # 1. Decision Tree
    dt, dt_m = train_decision_tree(X_train, y_train, X_test, y_test)
    models["decision_tree"] = dt
    metrics["decision_tree"] = dt_m

    # 2. Random Forest
    rf, rf_m = train_random_forest(X_train, y_train, X_test, y_test)
    models["random_forest"] = rf
    metrics["random_forest"] = rf_m

    # 3. XGBoost
    xgb_model, xgb_m = train_xgboost(X_train, y_train, X_test, y_test)
    models["xgboost"] = xgb_model
    metrics["xgboost"] = xgb_m

    # 4. LightGBM
    lgb_model, lgb_m = train_lightgbm(X_train, y_train, X_test, y_test)
    models["lightgbm"] = lgb_model
    metrics["lightgbm"] = lgb_m

    # 5. LSTM
    try:
        lstm_wrapper, lstm_m = train_lstm(X_train, y_train, X_test, y_test, epochs=epochs)
        models["lstm"] = lstm_wrapper
        metrics["lstm"] = lstm_m
    except Exception as exc:
        logger.error(f"LSTM training failed: {exc}")
        metrics["lstm"] = {"rmse": 9999, "mae": 9999, "mape": 9999, "r2": -1, "error": str(exc)}

    # 6. Hybrid
    if "lstm" in models:
        try:
            hybrid, hybrid_m = train_hybrid(X_train, y_train, X_test, y_test, models["lstm"], epochs=epochs)
            models["hybrid"] = hybrid
            metrics["hybrid"] = hybrid_m
        except Exception as exc:
            logger.error(f"Hybrid training failed: {exc}")
            metrics["hybrid"] = {"rmse": 9999, "mae": 9999, "mape": 9999, "r2": -1, "error": str(exc)}

    fi = compute_feature_importance(models, feature_cols)
    return models, metrics, fi

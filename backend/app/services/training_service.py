import os
import asyncio
import threading
from typing import Dict, Any, Optional
from datetime import datetime
from loguru import logger

from app.models.registry import ModelRegistry
from app.pipelines.preprocessing import preprocess_dataset
from app.pipelines.training_pipeline import run_training_pipeline, select_best_model
from app.utils.validators import validate_dataset

# Global training state
_training_state: Dict[str, Any] = {
    "status": "idle",          # idle | running | completed | failed
    "started_at": None,
    "completed_at": None,
    "progress": 0,
    "message": "No training job started.",
    "metrics": {},
    "best_model": None,
    "error": None,
}


def get_training_state() -> Dict[str, Any]:
    return dict(_training_state)


def _find_dataset(data_dir: str) -> Optional[str]:
    """Find the first supported dataset file in the data directory."""
    for fname in os.listdir(data_dir):
        ext = os.path.splitext(fname)[1].lower()
        if ext in (".csv", ".xlsx", ".xls"):
            return os.path.join(data_dir, fname)
    return None


def _run_training(registry: ModelRegistry, dataset_path: str, epochs: int):
    """Background training function (runs in a thread)."""
    global _training_state

    _training_state.update({
        "status": "running",
        "started_at": datetime.now().isoformat(),
        "progress": 5,
        "message": "Validating dataset...",
        "error": None,
    })

    try:
        # Validate
        is_valid, msg, df = validate_dataset(dataset_path)
        if not is_valid:
            raise ValueError(f"Dataset validation failed: {msg}")

        _training_state["progress"] = 15
        _training_state["message"] = f"Dataset valid ({len(df)} rows). Preprocessing..."

        # Preprocess
        X_train, X_test, y_train, y_test, scaler, feature_cols = preprocess_dataset(df)
        registry.save_scaler(scaler)

        _training_state["progress"] = 25
        _training_state["message"] = "Training Decision Tree & Random Forest..."

        # Train all models
        models, metrics, feature_importance = run_training_pipeline(
            X_train, X_test, y_train, y_test, feature_cols, epochs=epochs
        )

        _training_state["progress"] = 85
        _training_state["message"] = "Saving models..."

        # Save models
        for name, model in models.items():
            registry.save_model(name, model)

        # Select best model
        best_model = select_best_model(metrics)

        # Save metadata
        metadata = {
            "trained_at": datetime.now().isoformat(),
            "dataset_path": dataset_path,
            "n_samples": len(df),
            "n_features": len(feature_cols),
            "feature_columns": feature_cols,
            "metrics": metrics,
            "best_model": best_model,
            "feature_importance": feature_importance,
            "epochs": epochs,
        }
        registry.save_metadata(metadata)

        # Update registry internals
        registry._best_model_name = best_model
        registry._feature_columns = feature_cols
        registry._metadata = metadata

        _training_state.update({
            "status": "completed",
            "completed_at": datetime.now().isoformat(),
            "progress": 100,
            "message": f"Training completed. Best model: {best_model}",
            "metrics": metrics,
            "best_model": best_model,
        })
        logger.info(f"✅ Training complete. Best model: {best_model}")

    except Exception as exc:
        logger.error(f"❌ Training failed: {exc}")
        _training_state.update({
            "status": "failed",
            "completed_at": datetime.now().isoformat(),
            "progress": 0,
            "message": "Training failed.",
            "error": str(exc),
        })


def start_training(
    registry: ModelRegistry,
    data_dir: str,
    epochs: int = 10,
    dataset_filename: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Start model training in a background thread.
    Returns immediately with job status.
    """
    if _training_state["status"] == "running":
        return {"started": False, "message": "Training already in progress.", "state": get_training_state()}

    if dataset_filename:
        dataset_path = os.path.join(data_dir, dataset_filename)
    else:
        dataset_path = _find_dataset(data_dir)

    if not dataset_path or not os.path.exists(dataset_path):
        return {
            "started": False,
            "message": (
                f"No dataset found in {data_dir}. "
                "Please upload a CSV or Excel file to backend/data/raw/ and retry."
            ),
            "state": get_training_state(),
        }

    thread = threading.Thread(
        target=_run_training,
        args=(registry, dataset_path, epochs),
        daemon=True,
    )
    thread.start()

    return {
        "started": True,
        "message": f"Training started on dataset: {os.path.basename(dataset_path)}",
        "dataset": os.path.basename(dataset_path),
        "epochs": epochs,
        "state": get_training_state(),
    }

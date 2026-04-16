import os
import json
import pickle
from typing import Dict, Any, Optional, List
from loguru import logger


class ModelRegistry:
    """
    Central registry for all trained ML models and their metadata.
    Handles saving, loading, and querying model artifacts.
    """

    MODEL_NAMES = ["decision_tree", "random_forest", "xgboost", "lightgbm", "lstm", "hybrid"]
    SCALER_FILE = "scaler.pkl"
    METADATA_FILE = "metadata.json"

    def __init__(self, artifacts_dir: str):
        self.artifacts_dir = artifacts_dir
        self.models_dir = os.path.join(artifacts_dir, "models")
        os.makedirs(self.models_dir, exist_ok=True)

        self._models: Dict[str, Any] = {}
        self._scaler = None
        self._metadata: Dict[str, Any] = {}
        self._feature_columns: List[str] = []
        self._best_model_name: Optional[str] = None

    # ── Persistence ──────────────────────────────────────────────────────────

    def save_model(self, name: str, model: Any) -> None:
        path = os.path.join(self.models_dir, f"{name}.pkl")
        with open(path, "wb") as f:
            pickle.dump(model, f)
        self._models[name] = model
        logger.info(f"✅ Saved model: {name} → {path}")

    def save_scaler(self, scaler: Any) -> None:
        path = os.path.join(self.models_dir, self.SCALER_FILE)
        with open(path, "wb") as f:
            pickle.dump(scaler, f)
        self._scaler = scaler
        logger.info(f"✅ Saved scaler → {path}")

    def save_metadata(self, metadata: Dict[str, Any]) -> None:
        path = os.path.join(self.models_dir, self.METADATA_FILE)
        with open(path, "w") as f:
            json.dump(metadata, f, indent=2, default=str)
        self._metadata = metadata
        logger.info(f"✅ Saved metadata → {path}")

    def load_all(self) -> List[str]:
        """Load all available models and metadata. Returns list of loaded model names."""
        loaded = []

        # Load scaler
        scaler_path = os.path.join(self.models_dir, self.SCALER_FILE)
        if os.path.exists(scaler_path):
            with open(scaler_path, "rb") as f:
                self._scaler = pickle.load(f)
            logger.info("✅ Scaler loaded.")

        # Load metadata
        meta_path = os.path.join(self.models_dir, self.METADATA_FILE)
        if os.path.exists(meta_path):
            with open(meta_path, "r") as f:
                self._metadata = json.load(f)
            self._feature_columns = self._metadata.get("feature_columns", [])
            self._best_model_name = self._metadata.get("best_model", None)
            logger.info(f"✅ Metadata loaded. Best model: {self._best_model_name}")

        # Load models
        for name in self.MODEL_NAMES:
            path = os.path.join(self.models_dir, f"{name}.pkl")
            if os.path.exists(path):
                try:
                    with open(path, "rb") as f:
                        self._models[name] = pickle.load(f)
                    loaded.append(name)
                    logger.info(f"✅ Model loaded: {name}")
                except Exception as exc:
                    logger.error(f"❌ Failed to load {name}: {exc}")

        return loaded

    # ── Accessors ────────────────────────────────────────────────────────────

    def get_model(self, name: str) -> Optional[Any]:
        return self._models.get(name)

    def get_scaler(self) -> Optional[Any]:
        return self._scaler

    def get_metadata(self) -> Dict[str, Any]:
        return self._metadata

    def get_feature_columns(self) -> List[str]:
        return self._feature_columns

    def get_best_model_name(self) -> Optional[str]:
        return self._best_model_name

    def get_best_model(self) -> Optional[Any]:
        if self._best_model_name:
            return self._models.get(self._best_model_name)
        # Fallback: first available
        for name in self.MODEL_NAMES:
            if name in self._models:
                return self._models[name]
        return None

    def list_models(self) -> List[str]:
        return list(self._models.keys())

    def is_trained(self) -> bool:
        return len(self._models) > 0 and self._scaler is not None

    def get_metrics(self) -> Dict[str, Any]:
        return self._metadata.get("metrics", {})

    def get_feature_importance(self) -> Dict[str, Any]:
        return self._metadata.get("feature_importance", {})

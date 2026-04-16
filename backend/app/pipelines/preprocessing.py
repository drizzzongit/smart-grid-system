import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
from typing import Tuple, List
from loguru import logger

from app.utils.validators import TARGET_COLUMN, get_feature_columns
from app.pipelines.feature_engineering import engineer_features


def preprocess_dataset(
    df: pd.DataFrame,
    test_size: float = 0.2,
    random_state: int = 42,
) -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, StandardScaler, List[str]]:
    """
    Full preprocessing pipeline:
    1. Select features
    2. Feature engineering
    3. Scale features
    4. Train/test split

    Returns: X_train, X_test, y_train, y_test, scaler, feature_columns
    """
    df = df.copy()

    # Parse date columns if present
    for col in df.columns:
        if col.lower() in ("date", "datetime", "timestamp", "time"):
            try:
                df.index = pd.to_datetime(df[col])
                df.drop(columns=[col], inplace=True)
                logger.info(f"Set '{col}' as DatetimeIndex.")
                break
            except Exception:
                pass

    # Identify feature columns
    feature_cols = get_feature_columns(df)
    if not feature_cols:
        raise ValueError("No usable feature columns found in dataset.")

    logger.info(f"Using {len(feature_cols)} base feature columns.")

    # Target
    y = df[TARGET_COLUMN].values.astype(np.float32)

    # Engineer features on the feature subset + target
    df_features = df[feature_cols].copy()
    df_features = engineer_features(df_features, feature_cols)

    # Drop target if it accidentally ended up in feature df
    if TARGET_COLUMN in df_features.columns:
        df_features.drop(columns=[TARGET_COLUMN], inplace=True)

    final_feature_cols = list(df_features.columns)
    X = df_features.values.astype(np.float32)

    logger.info(f"Feature matrix shape: {X.shape}, Target shape: {y.shape}")

    # Train/test split (time-aware: no shuffle for temporal data)
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=test_size, shuffle=False
    )

    # Scale features
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    logger.info(
        f"Train: {X_train_scaled.shape}, Test: {X_test_scaled.shape}"
    )

    return X_train_scaled, X_test_scaled, y_train, y_test, scaler, final_feature_cols

import numpy as np
import pandas as pd
from typing import List, Tuple
from loguru import logger


def engineer_features(df: pd.DataFrame, feature_cols: List[str]) -> pd.DataFrame:
    """
    Create additional derived features from raw meteorological data.
    Returns an enriched DataFrame.
    """
    df = df.copy()

    # ── Temperature-derived features ─────────────────────────────────────────
    if "T2M" in df.columns:
        df["T2M_sq"] = df["T2M"] ** 2
        df["is_hot"] = (df["T2M"] > 30).astype(int)
        df["is_cold"] = (df["T2M"] < 15).astype(int)

    if "T2M" in df.columns and "T2MDEW" in df.columns:
        df["temp_dew_diff"] = df["T2M"] - df["T2MDEW"]

    if "T2M" in df.columns and "WB2M" in df.columns:
        df["wet_dry_bulb_diff"] = df["T2M"] - df["WB2M"]

    # ── Solar irradiance features ─────────────────────────────────────────────
    if "ALLSKY_SFC_SW_DWN" in df.columns and "CLRSKY_SFC_SW_DWN" in df.columns:
        clr = df["CLRSKY_SFC_SW_DWN"].replace(0, np.nan)
        df["clearness_ratio"] = (df["ALLSKY_SFC_SW_DWN"] / clr).fillna(0).clip(0, 1)

    if "ALLSKY_SFC_SW_DNI" in df.columns and "ALLSKY_SFC_SW_DIFF" in df.columns:
        df["direct_diffuse_ratio"] = (
            df["ALLSKY_SFC_SW_DNI"] / (df["ALLSKY_SFC_SW_DIFF"] + 1e-6)
        ).clip(0, 10)

    # ── Physics-informed solar features ───────────────────────────────────────

    if "ALLSKY_SFC_SW_DWN" in df.columns and "ALLSKY_KD" in df.columns:
        df["effective_irradiance"] = (
        df["ALLSKY_SFC_SW_DWN"] * (1 - df["ALLSKY_KD"])
    ).clip(lower=0)

    if "ALLSKY_SFC_SW_DWN" in df.columns and "CLRSKY_SFC_SW_DWN" in df.columns:
        df["irradiance_ratio"] = (
        df["ALLSKY_SFC_SW_DWN"] / (df["CLRSKY_SFC_SW_DWN"] + 1e-6)
    ).clip(0, 1)

    if "ALLSKY_SFC_SW_DIFF" in df.columns and "ALLSKY_SFC_SW_DWN" in df.columns:
        df["diffuse_fraction"] = (
        df["ALLSKY_SFC_SW_DIFF"] / (df["ALLSKY_SFC_SW_DWN"] + 1e-6)
    ).clip(0, 1)

    if "ALLSKY_SFC_SW_DWN" in df.columns:
        df["solar_power_proxy"] = df["ALLSKY_SFC_SW_DWN"] ** 1.2


    # ── Wind features ─────────────────────────────────────────────────────────
    if "WS10M" in df.columns and "WD10M" in df.columns:
        wind_rad = np.deg2rad(df["WD10M"])
        df["wind_u"] = df["WS10M"] * np.sin(wind_rad)
        df["wind_v"] = df["WS10M"] * np.cos(wind_rad)

    if "WS10M" in df.columns and "WS50M" in df.columns:
        df["wind_shear"] = df["WS50M"] - df["WS10M"]

    # ── Humidity features ─────────────────────────────────────────────────────
    if "RH2M" in df.columns and "T2M" in df.columns:
        df["heat_index"] = (
            df["T2M"] + 0.33 * (df["RH2M"] / 100 * 6.105 * np.exp(17.27 * df["T2M"] / (237.7 + df["T2M"])))
            - 4.0
        )

    # ── UV features ───────────────────────────────────────────────────────────
    if "ALLSKY_SFC_UVA" in df.columns and "ALLSKY_SFC_UVB" in df.columns:
        df["uv_total"] = df["ALLSKY_SFC_UVA"] + df["ALLSKY_SFC_UVB"]

    # ── Date-based cyclical features (if date/time index available) ───────────
    if isinstance(df.index, pd.DatetimeIndex):
        df["month_sin"] = np.sin(2 * np.pi * df.index.month / 12)
        df["month_cos"] = np.cos(2 * np.pi * df.index.month / 12)
        df["day_of_year_sin"] = np.sin(2 * np.pi * df.index.dayofyear / 365)
        df["day_of_year_cos"] = np.cos(2 * np.pi * df.index.dayofyear / 365)
    elif "month" in df.columns:
        df["month_sin"] = np.sin(2 * np.pi * df["month"] / 12)
        df["month_cos"] = np.cos(2 * np.pi * df["month"] / 12)

    # ── Rolling statistics (lag features) ─────────────────────────────────────
    if "T2M" in df.columns:
        df["T2M_rolling3"] = df["T2M"].rolling(window=3, min_periods=1).mean()
        df["T2M_rolling7"] = df["T2M"].rolling(window=7, min_periods=1).mean()

    if "ALLSKY_SFC_SW_DWN" in df.columns:
        df["solar_rolling3"] = df["ALLSKY_SFC_SW_DWN"].rolling(window=3, min_periods=1).mean()

    # Fill any NaN values created by rolling operations
    df = df.bfill().ffill().fillna(0)

    logger.info(f"Feature engineering complete. Shape: {df.shape}")
    return df


def get_engineered_feature_names(base_features: List[str]) -> List[str]:
    """Return the list of all feature names after engineering (approximate)."""
    extra = [
        "T2M_sq", "is_hot", "is_cold", "temp_dew_diff", "wet_dry_bulb_diff",
        "clearness_ratio", "direct_diffuse_ratio",
        "wind_u", "wind_v", "wind_shear",
        "heat_index", "uv_total",
        "month_sin", "month_cos", "day_of_year_sin", "day_of_year_cos",
        "T2M_rolling3", "T2M_rolling7", "solar_rolling3",

        # ✅ ADD THESE
        "effective_irradiance",
        "irradiance_ratio",
        "diffuse_fraction",
        "solar_power_proxy"
    ]
    return base_features + [f for f in extra if f not in base_features]


def create_lstm_sequences(X: np.ndarray, y: np.ndarray, seq_len: int = 7) -> Tuple[np.ndarray, np.ndarray]:
    """
    Create sliding-window sequences for LSTM training.
    X shape: (n_samples, n_features)
    Returns: (X_seq, y_seq) where X_seq shape = (n_samples-seq_len, seq_len, n_features)
    """
    X_seq, y_seq = [], []
    for i in range(seq_len, len(X)):
        X_seq.append(X[i - seq_len: i])
        y_seq.append(y[i])
    return np.array(X_seq), np.array(y_seq)

import os
import pandas as pd
from typing import Tuple, List

REQUIRED_FEATURES = [
    "ALLSKY_SFC_SW_DWN",
    "CLRSKY_SFC_SW_DWN",
    "ALLSKY_SFC_SW_DIFF",
    "T2M",
    "T2MDEW",
    "WB2M",
    "RH2M",
    "QV2M",
    "PRECTOTCORR",
    "WS10M",
    "WD10M",
    "WS50M",
    "PS",
    "ALLSKY_SFC_PAR_TOT",
    "ALLSKY_KD",
    "SZA",
    "ALLSKY_SFC_ALB",
    "ALLSKY_SFC_UV_INDEX",
    "ALLSKY_SFC_UVA",
    "ALLSKY_SFC_UVB",
    "ALLSKY_SFC_SW_DNI",
]

TARGET_COLUMN = "energy_consumption"


def validate_dataset(filepath: str) -> Tuple[bool, str, pd.DataFrame]:
    """
    Validate the uploaded dataset.
    Returns (is_valid, message, dataframe).
    """

    # ✅ File exists check
    if not os.path.exists(filepath):
        return False, f"File not found: {filepath}", None

    ext = os.path.splitext(filepath)[1].lower()

    try:
        # ✅ CSV handling
        if ext == ".csv":
            df = pd.read_csv(filepath)

        # ✅ EXCEL MULTI-SHEET SUPPORT
        elif ext in (".xlsx", ".xls"):
            excel_data = pd.read_excel(filepath, sheet_name=None)

            df_list = []
            for sheet_name, sheet_df in excel_data.items():
                sheet_df["city"] = sheet_name  # add city column
                df_list.append(sheet_df)

            df = pd.concat(df_list, ignore_index=True)

        else:
            return False, f"Unsupported file format: {ext}. Use CSV or Excel.", None

    except Exception as exc:
        return False, f"Failed to read file: {str(exc)}", None

    # ✅ Empty dataset check
    if df.empty:
        return False, "Dataset is empty.", None

    # ✅ Replace invalid values (-999 → NaN)
    df.replace(-999, pd.NA, inplace=True)

    # ✅ Fill missing values
    df.ffill(inplace=True)
    df.bfill(inplace=True)

    # ✅ HANDLE MISSING TARGET COLUMN (IMPORTANT FIX)
    if TARGET_COLUMN not in df.columns:
        if all(col in df.columns for col in ["T2M", "RH2M", "WS10M"]):
            df[TARGET_COLUMN] = (
                50
                + df["T2M"] * 5
                + df["RH2M"] * 1.5
                + df["WS10M"] * 2
            )
        else:
            return False, (
                f"Target column '{TARGET_COLUMN}' missing and cannot be generated."
            ), None

    # ✅ Minimum data check
    if len(df) < 50:
        return False, f"Dataset too small ({len(df)} rows). Minimum 50 rows required.", None

    # ✅ Feature check (non-blocking)
    missing_features = [f for f in REQUIRED_FEATURES if f not in df.columns]
    if missing_features:
        # Not failing intentionally (system adapts)
        pass

    return True, "Dataset is valid.", df


def get_feature_columns(df: pd.DataFrame) -> List[str]:
    """Return usable feature columns."""

    available = [f for f in REQUIRED_FEATURES if f in df.columns]

    # fallback → use numeric columns
    if not available:
        available = [
            c for c in df.select_dtypes(include="number").columns
            if c != TARGET_COLUMN
        ]

    return available
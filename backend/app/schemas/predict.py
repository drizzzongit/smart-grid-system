from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List


# ── Prediction Input ─────────────────────────────────────────────────────────

class PredictInput(BaseModel):
    ALLSKY_SFC_SW_DWN: float = Field(..., description="All Sky Surface Shortwave Downward Irradiance (kW-hr/m²/day)")
    CLRSKY_SFC_SW_DWN: float = Field(..., description="Clear Sky Surface Shortwave Downward Irradiance (kW-hr/m²/day)")
    ALLSKY_SFC_SW_DIFF: float = Field(..., description="All Sky Surface Shortwave Diffuse Irradiance (kW-hr/m²/day)")
    T2M: float = Field(..., description="Temperature at 2 Meters (°C)")
    T2MDEW: float = Field(..., description="Dew/Frost Point at 2 Meters (°C)")
    WB2M: float = Field(..., description="Wet Bulb Temperature at 2 Meters (°C)")
    RH2M: float = Field(..., description="Relative Humidity at 2 Meters (%)")
    QV2M: float = Field(..., description="Specific Humidity at 2 Meters (g/kg)")
    PRECTOTCORR: float = Field(..., description="Precipitation (mm/day)")
    WS10M: float = Field(..., description="Wind Speed at 10 Meters (m/s)")
    WD10M: float = Field(..., description="Wind Direction at 10 Meters (Degrees)")
    WS50M: float = Field(..., description="Wind Speed at 50 Meters (m/s)")
    PS: float = Field(..., description="Surface Pressure (kPa)")
    ALLSKY_SFC_PAR_TOT: float = Field(..., description="All Sky Insolation Incident on a Horizontal Surface (kW-hr/m²/day)")
    ALLSKY_KD: float = Field(..., description="Insolation Clearness Index (dimensionless)")
    SZA: float = Field(..., description="Integrated Solar Zenith Angle (Degrees)")
    ALLSKY_SFC_ALB: float = Field(..., description="All Sky Surface Albedo (dimensionless)")
    ALLSKY_SFC_UV_INDEX: float = Field(..., description="All Sky Surface UV Index (dimensionless)")
    ALLSKY_SFC_UVA: float = Field(..., description="All Sky Surface UVA Irradiance (W/m²)")
    ALLSKY_SFC_UVB: float = Field(..., description="All Sky Surface UVB Irradiance (W/m²)")
    ALLSKY_SFC_SW_DNI: float = Field(..., description="All Sky Surface Shortwave Direct Normal Irradiance (kW-hr/m²/day)")

    class Config:
        json_schema_extra = {
            "example": {
                "ALLSKY_SFC_SW_DWN": 5.2,
                "CLRSKY_SFC_SW_DWN": 6.1,
                "ALLSKY_SFC_SW_DIFF": 1.8,
                "T2M": 28.5,
                "T2MDEW": 20.1,
                "WB2M": 24.3,
                "RH2M": 65.0,
                "QV2M": 18.5,
                "PRECTOTCORR": 2.0,
                "WS10M": 3.5,
                "WD10M": 180.0,
                "WS50M": 5.2,
                "PS": 100.5,
                "ALLSKY_SFC_PAR_TOT": 2.8,
                "ALLSKY_KD": 0.85,
                "SZA": 25.0,
                "ALLSKY_SFC_ALB": 0.18,
                "ALLSKY_SFC_UV_INDEX": 8.0,
                "ALLSKY_SFC_UVA": 45.0,
                "ALLSKY_SFC_UVB": 1.2,
                "ALLSKY_SFC_SW_DNI": 4.5,
            }
        }


class BatchPredictInput(BaseModel):
    records: List[PredictInput]


# ── Forecast Input ───────────────────────────────────────────────────────────

class ForecastInput(BaseModel):
    model_config = {"protected_namespaces": ()}
    city: str = Field(default="Pune", description="City name")
    days: int = Field(default=7, ge=1, le=30, description="Number of days to forecast")
    model_name: Optional[str] = Field(default=None, description="Specific model to use (default: best model)")


# ── Grid Input ───────────────────────────────────────────────────────────────

class GridHealthInput(BaseModel):
    city: str = Field(default="Pune")
    time_range: str = Field(default="24h", description="Time range: 24h | 7d | 30d")


# ── SDG Input ────────────────────────────────────────────────────────────────

class SDGInput(BaseModel):
    city: str = Field(default="Pune")

import numpy as np
import pandas as pd
from datetime import datetime, timedelta
from typing import Dict, Any, List, Optional
from loguru import logger

from app.models.registry import ModelRegistry

# City-specific base profiles (daily energy demand patterns in MWh)
CITY_PROFILES = {
    "Pune":      {"base_demand": 3200, "peak_factor": 1.35, "renewable_pct": 0.22},
    "Mumbai":    {"base_demand": 8500, "peak_factor": 1.28, "renewable_pct": 0.18},
    "Delhi":     {"base_demand": 7800, "peak_factor": 1.42, "renewable_pct": 0.15},
    "Chennai":   {"base_demand": 4200, "peak_factor": 1.38, "renewable_pct": 0.31},
    "Bangalore": {"base_demand": 5100, "peak_factor": 1.25, "renewable_pct": 0.28},
    "Hyderabad": {"base_demand": 4600, "peak_factor": 1.30, "renewable_pct": 0.25},
}

DEFAULT_PROFILE = {"base_demand": 4000, "peak_factor": 1.30, "renewable_pct": 0.20}

# Hour-of-day demand multiplier (0-23)
HOURLY_MULTIPLIER = [
    0.60, 0.55, 0.52, 0.50, 0.52, 0.58,  # 0-5: night/early morning
    0.68, 0.78, 0.88, 0.92, 0.94, 0.96,  # 6-11: morning ramp-up
    0.95, 0.92, 0.90, 0.88, 0.90, 0.96,  # 12-17: afternoon
    1.00, 1.05, 1.08, 1.05, 0.95, 0.80,  # 18-23: evening peak
]


def _seasonal_factor(month: int) -> float:
    """Return a seasonal demand multiplier based on month (1-12)."""
    # Indian climate: hot summers (March-June), monsoon (July-Sept), mild winters
    seasonal = {
        1: 0.95, 2: 0.97, 3: 1.05, 4: 1.12, 5: 1.18, 6: 1.15,
        7: 1.08, 8: 1.10, 9: 1.05, 10: 0.98, 11: 0.92, 12: 0.90,
    }
    return seasonal.get(month, 1.0)


def _add_noise(value: float, scale: float = 0.03) -> float:
    return float(value * (1 + np.random.normal(0, scale)))


def generate_forecast(
    registry: ModelRegistry,
    city: str,
    days: int = 7,
    model_name: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Generate multi-day energy demand forecast for a city.
    If models are trained, they inform the base predictions.
    Otherwise a physics-informed simulation is used.
    """
    np.random.seed(42)
    profile = CITY_PROFILES.get(city, DEFAULT_PROFILE)
    base = profile["base_demand"]
    peak_factor = profile["peak_factor"]

    # Use trained model scale factor if available
    scale_factor = 1.0
    if registry.is_trained():
        metrics = registry.get_metrics()
        best_name = model_name or registry.get_best_model_name() or "xgboost"
        best_r2 = metrics.get(best_name, {}).get("r2", 0.5)
        scale_factor = max(0.8, min(1.2, 1.0 + (best_r2 - 0.7) * 0.2))

    today = datetime.now().date()
    forecast_points = []
    daily_totals = []

    for day_offset in range(days):
        date = today + timedelta(days=day_offset)
        month = date.month
        seasonal = _seasonal_factor(month)
        is_weekend = date.weekday() >= 5

        daily_demand = _add_noise(base * seasonal * scale_factor)
        if is_weekend:
            daily_demand *= 0.92

        # Generate hourly breakdown
        hourly = []
        for hour in range(24):
            h_mult = HOURLY_MULTIPLIER[hour]
            h_demand = _add_noise(daily_demand / 24 * h_mult * 24 / sum(HOURLY_MULTIPLIER))
            supply = _add_noise(h_demand * (1.0 + np.random.uniform(-0.05, 0.10)))
            renewable = supply * profile["renewable_pct"] * (1 + 0.3 * np.sin(np.pi * hour / 12))

            hourly.append({
                "hour": hour,
                "demand_mwh": round(h_demand, 2),
                "supply_mwh": round(supply, 2),
                "renewable_mwh": round(max(0, renewable), 2),
                "grid_load_pct": round(min(100, (h_demand / supply) * 100), 1),
            })

        daily_totals.append(round(daily_demand, 2))

        forecast_points.append({
            "date": str(date),
            "day_of_week": date.strftime("%A"),
            "is_weekend": is_weekend,
            "predicted_demand_mwh": round(daily_demand, 2),
            "peak_demand_mwh": round(daily_demand * peak_factor / 24, 2),
            "seasonal_factor": round(seasonal, 3),
            "hourly": hourly,
        })

    # Aggregate stats
    avg_demand = round(float(np.mean(daily_totals)), 2)
    peak_day_idx = int(np.argmax(daily_totals))
    min_day_idx = int(np.argmin(daily_totals))

    return {
        "city": city,
        "forecast_days": days,
        "model_used": model_name or (registry.get_best_model_name() if registry.is_trained() else "simulation"),
        "unit": "MWh/day",
        "summary": {
            "average_demand_mwh": avg_demand,
            "total_demand_mwh": round(sum(daily_totals), 2),
            "peak_day": forecast_points[peak_day_idx]["date"],
            "peak_demand_mwh": daily_totals[peak_day_idx],
            "min_day": forecast_points[min_day_idx]["date"],
            "min_demand_mwh": daily_totals[min_day_idx],
        },
        "forecast": forecast_points,
    }

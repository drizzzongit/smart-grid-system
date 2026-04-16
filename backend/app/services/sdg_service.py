import numpy as np
from typing import Dict, Any, List
from loguru import logger

from app.services.forecast_service import CITY_PROFILES, DEFAULT_PROFILE, _seasonal_factor
from app.services.grid_service import get_grid_health

# SDG 7 targets
SDG7_RENEWABLE_TARGET = 40.0   # % renewable by 2030 (India NDC)
SDG7_EFFICIENCY_TARGET = 35.0  # % efficiency improvement
CARBON_INTENSITY_COAL = 0.82   # tCO2/MWh
CARBON_INTENSITY_GAS  = 0.49   # tCO2/MWh
CARBON_INTENSITY_RENEW = 0.04  # tCO2/MWh (lifecycle)


def _compute_carbon_savings(renewable_mwh: float, total_mwh: float) -> float:
    """Estimate tCO2 saved by using renewable instead of coal baseline."""
    fossil_mwh = total_mwh - renewable_mwh
    baseline_emissions = total_mwh * CARBON_INTENSITY_COAL
    actual_emissions = (fossil_mwh * CARBON_INTENSITY_COAL * 0.85) + (renewable_mwh * CARBON_INTENSITY_RENEW)
    return round(max(0.0, baseline_emissions - actual_emissions), 2)


def compute_sdg_score(city: str) -> Dict[str, Any]:
    """
    Compute full SDG 7 metrics for a city.
    """
    profile = CITY_PROFILES.get(city, DEFAULT_PROFILE)
    base_demand = profile["base_demand"]
    renewable_pct = profile["renewable_pct"]

    # Get live grid health for the city (24h window)
    grid = get_grid_health(city, "24h")
    grid_score = grid["scores"]["grid_score"]
    actual_renewable_share = grid["summary"]["renewable_share_pct"]
    total_demand = grid["summary"]["total_demand_mwh"]
    total_renewable = grid["summary"]["total_renewable_mwh"]

    # Efficiency Score: ratio of useful energy delivered vs grid losses
    avg_load = grid["scores"]["avg_load_pct"]
    balance_score = grid["scores"]["balance_score"]
    efficiency_score = round((balance_score * 0.5 + min(100, avg_load * 1.2) * 0.5), 2)

    # Renewable Utilisation Score
    renewable_utilisation = round(
        min(100.0, (actual_renewable_share / SDG7_RENEWABLE_TARGET) * 100), 2
    )

    # Carbon Savings
    carbon_savings = _compute_carbon_savings(total_renewable, total_demand)

    # Grid Status Score (0-100) – weighted grid health
    grid_status_score = round(grid_score, 2)

    # SDG 7 Progress Score (0-100)
    sdg_progress = round(
        0.30 * efficiency_score
        + 0.30 * renewable_utilisation
        + 0.20 * grid_status_score
        + 0.20 * min(100, (carbon_savings / (total_demand * 0.5 + 1e-6)) * 100),
        2,
    )

    # Optimisation Suggestions
    suggestions = []
    if actual_renewable_share < SDG7_RENEWABLE_TARGET:
        gap = round(SDG7_RENEWABLE_TARGET - actual_renewable_share, 1)
        suggestions.append(
            f"Increase renewable capacity: current share is {actual_renewable_share:.1f}%, target is {SDG7_RENEWABLE_TARGET}% (gap: {gap}%)"
        )
    if grid["scores"]["load_score"] < 70:
        suggestions.append(
            "Implement demand-side management to reduce peak load — consider time-of-use tariffs."
        )
    if grid["scores"]["balance_score"] < 75:
        suggestions.append(
            "Deploy grid-scale battery storage to improve supply-demand balance and reduce curtailment."
        )
    if efficiency_score < 75:
        suggestions.append(
            "Upgrade aging transmission and distribution infrastructure to reduce line losses."
        )
    if carbon_savings < 50:
        suggestions.append(
            "Prioritise solar and wind deployment to improve carbon savings and meet NDC targets."
        )
    if not suggestions:
        suggestions.append(
            f"{city} is performing well on SDG 7 metrics. Focus on sustaining current renewable trajectory."
        )

    return {
        "city": city,
        "sdg_progress_score": sdg_progress,
        "efficiency_score": efficiency_score,
        "renewable_utilisation": renewable_utilisation,
        "carbon_savings_estimate_tco2": carbon_savings,
        "grid_status_score": grid_status_score,
        "renewable_share_pct": actual_renewable_share,
        "target_renewable_pct": SDG7_RENEWABLE_TARGET,
        "optimization_suggestions": suggestions,
        "radar_metrics": {
            "Efficiency": efficiency_score,
            "Renewables": renewable_utilisation,
            "Carbon Savings": round(min(100, carbon_savings / (total_demand * 0.5 + 1e-6) * 100), 2),
            "Grid Health": grid_status_score,
            "SDG Progress": sdg_progress,
        },
    }


def compute_all_sdg_scores() -> List[Dict[str, Any]]:
    """Compute SDG 7 scores for all available cities."""
    results = []
    for city in CITY_PROFILES.keys():
        try:
            result = compute_sdg_score(city)
            results.append(result)
        except Exception as exc:
            logger.error(f"SDG score failed for {city}: {exc}")
    # Sort by SDG progress score descending
    results.sort(key=lambda x: x["sdg_progress_score"], reverse=True)
    return results

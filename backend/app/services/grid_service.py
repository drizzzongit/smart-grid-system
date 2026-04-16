import numpy as np
from datetime import datetime, timedelta
from typing import Dict, Any, List
from loguru import logger

from app.services.forecast_service import CITY_PROFILES, DEFAULT_PROFILE, HOURLY_MULTIPLIER, _seasonal_factor, _add_noise

# Voltage thresholds (per unit)
VOLTAGE_NOMINAL = 1.0
VOLTAGE_UPPER = 1.05
VOLTAGE_LOWER = 0.95


def _compute_voltage(load_pct: float) -> float:
    """Simulate voltage deviation based on grid load percentage."""
    if load_pct < 60:
        return VOLTAGE_NOMINAL + (60 - load_pct) * 0.001
    elif load_pct > 90:
        return VOLTAGE_NOMINAL - (load_pct - 90) * 0.002
    return VOLTAGE_NOMINAL - (load_pct - 60) * 0.0005


def _compute_ramp_rate(demand_series: List[float]) -> List[float]:
    """MW/hr ramp rates between consecutive intervals."""
    rates = [0.0]
    for i in range(1, len(demand_series)):
        rates.append(abs(demand_series[i] - demand_series[i - 1]))
    return rates


def _generate_timeseries(
    city: str,
    time_range: str,
    profile: Dict,
) -> List[Dict[str, Any]]:
    """
    Generate timeseries data for grid health based on time_range.
    time_range: '24h' | '7d' | '30d'
    """
    np.random.seed(int(datetime.now().timestamp()) % 1000)
    base = profile["base_demand"]
    renewable_pct = profile["renewable_pct"]
    now = datetime.now()

    if time_range == "24h":
        intervals = 24
        delta = timedelta(hours=1)
        fmt = "%H:%M"
    elif time_range == "7d":
        intervals = 7 * 24
        delta = timedelta(hours=1)
        fmt = "%m/%d %H:%M"
    elif time_range == "30d":
        intervals = 30
        delta = timedelta(days=1)
        fmt = "%m/%d"
    else:
        intervals = 24
        delta = timedelta(hours=1)
        fmt = "%H:%M"

    points = []
    seasonal = _seasonal_factor(now.month)

    for i in range(intervals):
        ts = now - delta * (intervals - 1 - i)

        if time_range in ("24h", "7d"):
            h_mult = HOURLY_MULTIPLIER[ts.hour]
            h_factor = h_mult / (sum(HOURLY_MULTIPLIER) / 24)
        else:
            h_factor = 1.0

        daily = base * seasonal * h_factor
        demand = _add_noise(daily, scale=0.04)
        supply = _add_noise(demand * np.random.uniform(0.97, 1.08), scale=0.02)
        renewable = supply * renewable_pct * (1 + 0.2 * np.sin(np.pi * ts.hour / 12 if time_range in ("24h", "7d") else 0))
        renewable = max(0, renewable)

        voltage = _compute_voltage((demand / supply) * 100)
        freq = _add_noise(50.0, scale=0.001)  # Hz, nominal 50 Hz (India)

        points.append({
            "timestamp": ts.strftime(fmt),
            "demand_mwh": round(demand, 2),
            "supply_mwh": round(supply, 2),
            "renewable_mwh": round(renewable, 2),
            "load_pct": round(min(100, (demand / supply) * 100), 2),
            "voltage_pu": round(voltage, 4),
            "frequency_hz": round(freq, 3),
            "imbalance_mwh": round(abs(supply - demand), 2),
        })

    return points


def _detect_peaks(timeseries: List[Dict]) -> List[Dict]:
    """Identify peak demand intervals (top 10%)."""
    demands = [p["demand_mwh"] for p in timeseries]
    threshold = np.percentile(demands, 90)
    peaks = []
    for i, p in enumerate(timeseries):
        if p["demand_mwh"] >= threshold:
            peaks.append({"index": i, "timestamp": p["timestamp"], "demand_mwh": p["demand_mwh"]})
    return peaks


def _generate_alerts(timeseries: List[Dict], city: str) -> List[Dict]:
    """Generate grid alerts based on anomalies in the timeseries."""
    alerts = []
    for p in timeseries:
        if p["load_pct"] > 95:
            alerts.append({
                "severity": "critical",
                "type": "overload",
                "message": f"{city}: Grid overload detected at {p['timestamp']} — load {p['load_pct']}%",
                "timestamp": p["timestamp"],
                "value": p["load_pct"],
            })
        elif p["load_pct"] > 85:
            alerts.append({
                "severity": "warning",
                "type": "high_load",
                "message": f"{city}: High grid load at {p['timestamp']} — {p['load_pct']}%",
                "timestamp": p["timestamp"],
                "value": p["load_pct"],
            })

        if p["voltage_pu"] > VOLTAGE_UPPER or p["voltage_pu"] < VOLTAGE_LOWER:
            alerts.append({
                "severity": "warning",
                "type": "voltage_deviation",
                "message": f"{city}: Voltage deviation at {p['timestamp']} — {p['voltage_pu']:.4f} pu",
                "timestamp": p["timestamp"],
                "value": p["voltage_pu"],
            })

        if abs(p["frequency_hz"] - 50.0) > 0.3:
            alerts.append({
                "severity": "warning",
                "type": "frequency_deviation",
                "message": f"{city}: Frequency deviation at {p['timestamp']} — {p['frequency_hz']} Hz",
                "timestamp": p["timestamp"],
                "value": p["frequency_hz"],
            })

    # Deduplicate — keep at most 10 most recent alerts
    return alerts[-10:] if len(alerts) > 10 else alerts


def compute_grid_scores(timeseries: List[Dict]) -> Dict[str, float]:
    """Compute aggregate grid health scores (0-100)."""
    demands = np.array([p["demand_mwh"] for p in timeseries])
    supplies = np.array([p["supply_mwh"] for p in timeseries])
    loads = np.array([p["load_pct"] for p in timeseries])
    voltages = np.array([p["voltage_pu"] for p in timeseries])
    ramps = _compute_ramp_rate(demands.tolist())

    # Load Score: penalise overloads
    avg_load = float(np.mean(loads))
    load_score = max(0.0, 100.0 - abs(avg_load - 75) * 1.2)

    # Balance Score: supply vs demand balance
    imbalances = np.abs(supplies - demands) / (demands + 1e-6)
    balance_score = max(0.0, 100.0 - float(np.mean(imbalances)) * 500)

    # Ramp Score: penalise steep ramp rates
    max_ramp = float(np.max(ramps)) if ramps else 0
    ramp_score = max(0.0, 100.0 - max_ramp / (demands.mean() + 1e-6) * 100)

    # Voltage Score: penalise deviation from nominal
    voltage_dev = float(np.mean(np.abs(voltages - VOLTAGE_NOMINAL)))
    voltage_score = max(0.0, 100.0 - voltage_dev * 2000)

    # Composite Grid Score
    grid_score = round(
        0.30 * load_score + 0.25 * balance_score + 0.20 * ramp_score + 0.25 * voltage_score, 2
    )

    demand_supply_ratio = float(np.mean(demands / (supplies + 1e-6)))
    imbalance_pct = float(np.mean(imbalances) * 100)

    return {
        "load_score": round(load_score, 2),
        "balance_score": round(balance_score, 2),
        "ramp_score": round(ramp_score, 2),
        "voltage_score": round(voltage_score, 2),
        "grid_score": grid_score,
        "demand_supply_ratio": round(demand_supply_ratio, 4),
        "imbalance_pct": round(imbalance_pct, 4),
        "avg_load_pct": round(avg_load, 2),
    }


def get_grid_health(city: str, time_range: str) -> Dict[str, Any]:
    """Main function: compute full grid health report for a city."""
    profile = CITY_PROFILES.get(city, DEFAULT_PROFILE)

    timeseries = _generate_timeseries(city, time_range, profile)
    scores = compute_grid_scores(timeseries)
    peaks = _detect_peaks(timeseries)
    alerts = _generate_alerts(timeseries, city)

    # Distribution stats
    demands = [p["demand_mwh"] for p in timeseries]
    renewables = [p["renewable_mwh"] for p in timeseries]
    total_demand = sum(demands)
    total_renewable = sum(renewables)
    renewable_share = (total_renewable / total_demand * 100) if total_demand > 0 else 0

    # Energy mix (approximate)
    energy_mix = {
        "renewable": round(renewable_share, 1),
        "coal": round(max(0, (100 - renewable_share) * 0.55), 1),
        "gas": round(max(0, (100 - renewable_share) * 0.30), 1),
        "nuclear": round(max(0, (100 - renewable_share) * 0.10), 1),
        "hydro": round(max(0, (100 - renewable_share) * 0.05), 1),
    }

    return {
        "city": city,
        "time_range": time_range,
        "scores": scores,
        "energy_mix": energy_mix,
        "peaks": peaks[:5],  # Top 5 peaks
        "alerts": alerts,
        "timeseries": timeseries,
        "summary": {
            "total_demand_mwh": round(total_demand, 2),
            "total_supply_mwh": round(sum(p["supply_mwh"] for p in timeseries), 2),
            "total_renewable_mwh": round(total_renewable, 2),
            "renewable_share_pct": round(renewable_share, 2),
            "n_alerts": len(alerts),
            "n_peaks": len(peaks),
        },
    }

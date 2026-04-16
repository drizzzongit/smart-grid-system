from fastapi import APIRouter, Request, Query
from typing import Optional
from loguru import logger

from app.schemas.predict import ForecastInput
from app.services.forecast_service import generate_forecast
from app.utils.response import success_response, error_response

router = APIRouter()


@router.get("/forecast")
async def get_forecast(
    request: Request,
    city: str = Query(default="Pune"),
    days: int = Query(default=7, ge=1, le=30),
    model_name: Optional[str] = Query(default=None),
):
    """Generate multi-day energy demand forecast for a city."""
    registry = request.app.state.registry
    try:
        result = generate_forecast(registry, city=city, days=days, model_name=model_name)
        return success_response(result)
    except Exception as exc:
        logger.error(f"Forecast error: {exc}")
        return error_response(str(exc), status_code=500)


@router.post("/forecast")
async def post_forecast(request: Request, payload: ForecastInput):
    """Generate forecast via POST body."""
    registry = request.app.state.registry
    try:
        result = generate_forecast(
            registry,
            city=payload.city,
            days=payload.days,
            model_name=payload.model_name,
        )
        return success_response(result)
    except Exception as exc:
        logger.error(f"Forecast error: {exc}")
        return error_response(str(exc), status_code=500)


@router.get("/forecast/model-metrics")
async def model_metrics(request: Request):
    """Return training metrics for all models."""
    registry = request.app.state.registry
    if not registry.is_trained():
        return error_response("No trained models. Please train via POST /api/v1/train.", status_code=503)

    metrics = registry.get_metrics()
    metadata = registry.get_metadata()

    return success_response({
        "best_model": registry.get_best_model_name(),
        "metrics": metrics,
        "trained_at": metadata.get("trained_at"),
        "n_samples": metadata.get("n_samples"),
        "n_features": metadata.get("n_features"),
        "epochs": metadata.get("epochs"),
    })

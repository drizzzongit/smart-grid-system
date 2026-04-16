from fastapi import APIRouter, Request, Query
from loguru import logger

from app.services.grid_service import get_grid_health
from app.utils.response import success_response, error_response

router = APIRouter()


@router.get("/grid/health")
async def grid_health(
    city: str = Query(default="Pune"),
    time_range: str = Query(default="24h", regex="^(24h|7d|30d)$"),
):
    """Return comprehensive grid health analytics for a city."""
    try:
        result = get_grid_health(city=city, time_range=time_range)
        return success_response(result)
    except Exception as exc:
        logger.error(f"Grid health error: {exc}")
        return error_response(str(exc), status_code=500)

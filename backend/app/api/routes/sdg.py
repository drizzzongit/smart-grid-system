from fastapi import APIRouter, Query
from loguru import logger

from app.services.sdg_service import compute_sdg_score, compute_all_sdg_scores
from app.utils.response import success_response, error_response

router = APIRouter()


@router.get("/sdg/score")
async def sdg_score(city: str = Query(default="Pune")):
    """Compute SDG 7 metrics for a specific city."""
    try:
        result = compute_sdg_score(city)
        return success_response(result)
    except Exception as exc:
        logger.error(f"SDG score error for {city}: {exc}")
        return error_response(str(exc), status_code=500)


@router.get("/sdg/all")
async def sdg_all():
    """Return SDG 7 metrics for all cities, sorted by performance."""
    try:
        results = compute_all_sdg_scores()
        return success_response({
            "count": len(results),
            "cities": results,
        })
    except Exception as exc:
        logger.error(f"SDG all-cities error: {exc}")
        return error_response(str(exc), status_code=500)

from fastapi import APIRouter, Request
from app.utils.response import success_response

router = APIRouter()


@router.get("/health")
async def health_check(request: Request):
    registry = request.app.state.registry
    return success_response({
        "api": "healthy",
        "models_loaded": registry.list_models(),
        "is_trained": registry.is_trained(),
        "best_model": registry.get_best_model_name(),
    })
